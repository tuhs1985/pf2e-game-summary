import { z } from "zod";
import { templateSchema, draftSchema, idSchema } from "./model.ts";
import { emptyLibrary, restoreLibrary, type Library } from "./library.ts";
import { validateTemplate } from "./references.ts";

const recordSchema = z.strictObject({
  counter: z.number().int().nonnegative(),
  library: z.strictObject({
    templates: z.array(templateSchema),
    drafts: z.array(draftSchema).min(1),
    current: idSchema,
  }),
});

function connect(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("game-summary-v2", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("workspace");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error("Browser storage is blocked."));
  });
}

export async function openStorage() {
  const db = await connect();
  db.onversionchange = () => db.close();
  const raw = await new Promise<unknown>((resolve, reject) => {
    const req = db.transaction("workspace").objectStore("workspace").get("library");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const record =
    raw === undefined ? { counter: 0, library: emptyLibrary() } : recordSchema.parse(raw);
  if (
    !record.library.drafts.some((d) => d.id === record.library.current) ||
    [...record.library.templates, ...record.library.drafts.map((d) => d.template)].some(
      (t) => validateTemplate(t).length,
    )
  ) {
    db.close();
    throw Error("Incompatible stored data.");
  }
  let expected = record.counter;
  // One atomic snapshot keeps drafts and template revisions consistent. Never
  // overwrite newer work from another tab opened on the same origin.
  function save(library: Library): Promise<void> {
    return new Promise((resolve, reject) => {
      const tx = db.transaction("workspace", "readwrite");
      const store = tx.objectStore("workspace");
      const req = store.get("library");
      let conflict = false;
      req.onsuccess = () => {
        if ((req.result?.counter ?? 0) !== expected) {
          conflict = true;
          tx.abort();
          return;
        }
        store.put({ counter: expected + 1, library }, "library");
      };
      tx.oncomplete = () => {
        expected++;
        resolve();
      };
      tx.onabort = () =>
        reject(
          Error(
            conflict
              ? "Another tab has saved changes. Export your work before reloading."
              : "Changes are in memory only. Export your work before closing.",
          ),
        );
    });
  }
  return { library: restoreLibrary(record.library), save, close: () => db.close() };
}
export type Storage = Awaited<ReturnType<typeof openStorage>>;
