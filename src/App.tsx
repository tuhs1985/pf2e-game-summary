import { useState, useEffect } from "react";
import { makeTemplate, type Draft, type Template } from "./core/model.ts";
import {
  allTemplates,
  currentDraft,
  deleteTemplate,
  emptyLibrary,
  nameUsed,
  saveTemplate,
  updateDraft,
  useTemplate,
} from "./core/library.ts";
import { Session } from "./ui/Session.tsx";
import { Designer } from "./ui/Designer.tsx";
import { NewSession, Drafts } from "./ui/Drafts.tsx";
import { Files } from "./ui/Files.tsx";
import { DialogButton } from "./ui/Controls.tsx";
import { PortalLink } from "./ui/PortalLink.tsx";
import { Instructions } from "./ui/Instructions.tsx";
import { openStorage, type Storage } from "./core/storage.ts";

export default function App() {
  const [storage, ready] = useState<Storage | null>();
  useEffect(() => {
    let active = true,
      db: Storage | undefined;
    openStorage()
      .then((s) => {
        if (!active) {
          s.close();
          return;
        }
        db = s;
        ready(s);
      })
      .catch(() => {
        if (active) ready(null);
      });
    return () => {
      active = false;
      db?.close();
    };
  }, []);
  if (storage === undefined) return <p role="status">Opening drafts…</p>;
  return <Workspace storage={storage} />;
}

function Workspace({ storage }: { storage: Storage | null }) {
  const [library, setLibrary] = useState(
    () => storage?.library ?? emptyLibrary(),
  );
  const [saved, markSaved] = useState(library);
  const [saveError, setSaveError] = useState("");
  useEffect(() => {
    if (!storage || library === saved) return;
    let active = true;
    storage
      .save(library)
      .then(() => {
        if (active) {
          markSaved(library);
          setSaveError("");
        }
      })
      .catch((err: Error) => {
        if (active) setSaveError(err.message);
      });
    return () => {
      active = false;
    };
  }, [library, saved, storage]);
  const [design, designMode] = useState(false);
  const [blank, setBlank] = useState<Template>();
  const [dirty, setDirty] = useState(false);
  const [dialog, open] = useState("");
  const draft = currentDraft(library);
  const templates = allTemplates(library);
  const installed = templates.find((t) => t.id === draft.template.id);
  const current = installed ?? draft.template;
  const template = blank || current;
  useEffect(() => {
    if (!dirty && saved === library) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, storage, saved, library]);
  function discard() {
    return !dirty || confirm("Discard unsaved changes to this template?");
  }
  function mode(next: boolean) {
    if (next === design || !discard()) return;
    setDirty(false);
    setBlank(undefined);
    designMode(next);
    window.scrollTo(0, 0);
  }
  function choose(id: string, name = "Untitled template") {
    if (!discard()) return;
    const create = id === "blank";
    window.scrollTo(0, 0);
    setDirty(create);
    if (create) {
      setBlank(makeTemplate(name));
      designMode(true);
    } else {
      setBlank(undefined);
      const next = templates.find((t) => t.id === id);
      if (next) setLibrary(useTemplate(library, next));
    }
  }
  async function save(t: Template, use: boolean) {
    if (!storage)
      throw new Error(
        "Storage unavailable. Your Designer edits remain in memory. Keep this page open and retry when storage is available.",
      );
    const next =
      installed || t !== draft.template ? saveTemplate(library, t) : library;
    try {
      await storage.save(next);
    } catch (err) {
      throw new Error(
        "Could not save the template. Your Designer edits are still here. " +
          (err instanceof Error ? err.message : "Try again."),
      );
    }
    setLibrary(next);
    markSaved(next);
    setSaveError("");
    setBlank(undefined);
    setDirty(false);
    designMode(!use);
    window.scrollTo(0, 0);
  }
  function removeTemplate() {
    const warning = dirty ? " Unsaved template edits will be lost." : "";
    if (
      !confirm(
        `Delete “${template.name}” from this device?${warning} Filled-in sessions will remain in Drafts.`,
      )
    )
      return;
    setLibrary(deleteTemplate(library, template.id));
    setDirty(false);
    designMode(false);
    window.scrollTo(0, 0);
  }
  function update(d: Draft) {
    setLibrary((l) => updateDraft(l, d));
  }
  function close() {
    open("");
  }
  function resume(d: Draft) {
    update(d);
    close();
    window.scrollTo(0, 0);
  }
  const saveStatus = dirty
    ? "Save the template to keep and share your edits."
    : storage && !saveError
      ? saved === library
        ? "Saved on this device"
        : "Saving…"
      : "In memory only";
  return (
    <>
      <div className="workspace-header">
        <div className="app-title">
          <PortalLink />
          <h1>Game Summary</h1>
        </div>
        <Instructions />
      </div>
      <header>
        <nav>
          <button aria-pressed={!design} onClick={() => mode(false)}>
            Session
          </button>
          <button aria-pressed={design} onClick={() => mode(true)}>
            Designer
          </button>
        </nav>
        <select
          aria-label="Template"
          value={blank ? "blank" : current.id}
          onChange={(e) => choose(e.target.value)}
        >
          {!installed && (
            <option disabled value={current.id}>
              {current.name} (saved draft)
            </option>
          )}
          {templates.map((t) => (
            <option value={t.id} key={t.id}>
              {t.name}
            </option>
          ))}
          <option value="blank">+ Blank template</option>
        </select>
        <DialogButton onClick={() => open("files")}>Files</DialogButton>
        {blank && <small>Session uses {current.name}</small>}
      </header>
      {(!storage || saveError) && (
        <p role="status" className="storage bad">
          {saveError ||
            "Storage unavailable. Use Files to export your work before closing."}
        </p>
      )}
      {design ? (
        <Designer
          saveStatus={saveStatus}
          key={template.id}
          template={template}
          onNew={(name) => choose("blank", name)}
          isNew={!!blank}
          nameUsed={(t) => nameUsed(library, t)}
          onDirty={setDirty}
          save={save}
          onDelete={
            library.templates.some((t) => t.id === template.id)
              ? removeTemplate
              : undefined
          }
        />
      ) : (
        <Session
          saveStatus={saveStatus}
          key={draft.id}
          draft={draft}
          update={update}
          actions={
            <>
              <nav>
                <DialogButton onClick={() => open("drafts")}>
                  Drafts
                </DialogButton>
                <DialogButton onClick={() => open("new")}>
                  New session
                </DialogButton>
              </nav>
              {draft.template.revision !== current.revision && (
                <small>
                  Using saved revision {draft.template.revision} of{" "}
                  {draft.template.name}. New sessions use revision{" "}
                  {current.revision}.
                </small>
              )}
            </>
          }
        />
      )}
      {dialog === "new" && (
        <NewSession
          draft={draft}
          current={current}
          start={resume}
          close={close}
        />
      )}
      {dialog === "files" && (
        <Files
          library={library}
          template={current}
          unsaved={dirty}
          close={close}
          load={(next) => {
            if (discard()) {
              setLibrary(next);
              setDirty(false);
              setBlank(undefined);
              designMode(false);
              close();
              window.scrollTo(0, 0);
            }
          }}
        />
      )}
      {dialog === "drafts" && (
        <Drafts
          list={library.drafts}
          active={draft.id}
          resume={resume}
          close={close}
          remove={(id) =>
            setLibrary({
              ...library,
              drafts: library.drafts.filter((d) => d.id !== id),
            })
          }
        />
      )}
    </>
  );
}
