import { z } from "zod";
import {
  draftSchema,
  fieldsOf,
  isList,
  templateSchema,
  uid,
  type Template,
  type Draft,
} from "./model.ts";
import { validateTemplate } from "./references.ts";
import { validUrl, validSetting } from "./values.ts";
import { nameUsed, saveTemplate, updateDraft, type Library } from "./library.ts";

const fileSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("template"), version: z.literal(1), template: templateSchema }),
  z.strictObject({ kind: z.literal("session"), version: z.literal(1), session: draftSchema }),
]);
export type Portable = z.infer<typeof fileSchema>;
export const limitBytes = 8 * 1024 * 1024;

export function shareTemplate(definition: Template): Portable {
  // A schema-checked definition is the only input. Draft values never enter this path.
  const template = templateSchema.parse(definition);
  for (const f of fieldsOf(template)) {
    f.example = "";
    if (f.private || f.kind === "mention" || isList(f.kind)) f.initial = "";
    for (const c of f.columns) {
      c.example = "";
      if (f.private || c.kind === "mention") c.initial = "";
    }
  }
  return { kind: "template", version: 1, template };
}
export function sessionFile(session: Draft): Portable {
  return { kind: "session", version: 1, session: structuredClone(session) };
}
export function definitionOf(file: Portable) {
  return file.kind === "template" ? file.template : file.session.template;
}

function checkDraft(draft: Draft, provided: Draft) {
  if (
    !provided.id ||
    Object.values(provided.answers).some((a) =>
      a.rows?.some((r) => !r.id || r.extras?.some((x) => !x.id)),
    )
  )
    throw Error("Missing session or row identifier.");
  const fields = fieldsOf(draft.template);
  const ids = new Set<string>();
  function unique(id: string) {
    if (ids.has(id)) throw Error("Repeated row identifier.");
    ids.add(id);
  }
  function checkChoice(setId: string, id: string) {
    if (id && !draft.template.choices.find((s) => s.id === setId)?.options.some((o) => o.id === id))
      throw Error("The session refers to a missing choice.");
  }
  function checkControl(kind: string, setId: string, value: string) {
    if (kind === "link" && value && !validUrl(value))
      throw Error("A link in this file is invalid. Use HTTP or HTTPS.");
    if (kind === "choice") checkChoice(setId, value);
    if ((kind === "date" || kind === "toggle") && !validSetting(kind, value))
      throw Error("Invalid " + kind + " value.");
  }
  for (const [id, a] of Object.entries(draft.answers)) {
    // Rows are addressed by field and row ID. Separate single records can both be "record".
    ids.clear();
    const f = fields.find((x) => x.id === id);
    if (!f) throw Error("The session refers to a missing field.");
    if (!isList(f.kind) && a.rows.length) throw Error("Unexpected list data in " + f.label + ".");
    if (f.single && a.rows.length > 1) throw Error(f.label + " only supports a single record.");
    if (a.selected.length && (f.kind !== "multi" || new Set(a.selected).size !== a.selected.length))
      throw Error("Invalid selections in " + f.label + ".");
    checkControl(f.kind, f.setId, a.text);
    for (const value of a.selected) checkChoice(f.setId, value);
    for (const row of a.rows) {
      unique(row.id);
      if (row.extras.length && f.kind !== "calculated" && !f.nested)
        throw Error("Unexpected child entries in " + f.label + ".");
      if (f.kind === "links") checkControl("link", "", row.value);
      if (f.kind === "awards") checkChoice(f.setId, row.choice);
      for (const [key, value] of Object.entries(row.cells)) {
        const c = f.columns.find((col) => col.id === key);
        if (!c) throw Error("Unknown column in " + f.label + ".");
        checkControl(c.kind, c.setId, value);
      }
      row.extras.forEach((e) => unique(e.id));
    }
  }
}

export function openFile(json: string): Portable {
  if (new Blob([json]).size > limitBytes) throw Error("Files must be 8 MB or smaller.");
  let raw: unknown;
  try {
    raw = JSON.parse(json, (k, v) => {
      if (["__proto__", "prototype", "constructor"].includes(k)) throw Error();
      return v;
    });
  } catch {
    throw Error("Choose a valid Game Summary JSON file.");
  }
  if (!raw || typeof raw !== "object" || !("version" in raw) || raw.version !== 1)
    throw Error("Unsupported file version. Choose a V2 template or session export.");
  const parsed = fileSchema.safeParse(raw);
  if (!parsed.success) {
    const where = parsed.error.issues[0]?.path.join(".") || "file type";
    throw Error("Invalid Game Summary file. Check " + where + ".");
  }
  const file = parsed.data,
    t = definitionOf(file);
  // Creation defaults (especially generated IDs) cannot repair a partial file on import.
  const source = raw as Portable;
  const provided = definitionOf(source);
  if (
    !provided.id ||
    !provided.revision ||
    provided.sections.some(
      (s) => !s.id || !s.fields || s.fields.some((f) => !f.id || f.columns?.some((c) => !c.id)),
    ) ||
    provided.layout?.some((b) => !b.id) ||
    provided.choices?.some((s) => !s.id || s.options.some((o) => !o.id))
  )
    throw Error("Template identifiers or revision missing.");
  if (!fieldsOf(t).length || fieldsOf(t).length > 500)
    throw Error("Templates must have between 1 and 500 fields.");
  const issue = validateTemplate(t)[0];
  if (issue) throw Error(issue);
  if (file.kind === "session" && source.kind === "session")
    checkDraft(file.session, source.session);
  return file;
}

export function importCopy(l: Library, file: Portable): Library {
  const template = structuredClone(definitionOf(file));
  template.id = uid();
  const base = template.name.slice(0, 158);
  for (let i = 1; nameUsed(l, template); i++)
    template.name = base + " (copy" + (i === 1 ? "" : " " + i) + ")";
  if (file.kind === "template") return saveTemplate(l, template);
  const draft = { ...structuredClone(file.session), template, id: uid(), updated: Date.now() };
  return updateDraft({ ...l, templates: [template, ...l.templates] }, draft);
}
