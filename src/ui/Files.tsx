import { useEffect, useRef, useState } from "react";
import { catalogFolder, listTemplates, loadTemplate } from "../core/catalog.ts";
import {
  definitionOf,
  importCopy,
  limitBytes,
  openFile,
  sessionFile,
  shareTemplate,
  type Portable,
} from "../core/files.ts";
import { currentDraft, type Library } from "../core/library.ts";
import { fieldsOf, type Template } from "../core/model.ts";
import { Modal } from "./Controls.tsx";

function download(data: Portable) {
  const type = data.kind;
  const name =
    definitionOf(data)
      .name.replace(/[^\p{L}\p{N}_. -]/gu, "")
      .trim()
      .slice(0, 80) || "Game Summary";
  const payload = JSON.stringify(data, null, 2);
  // Avoid producing a file which the import flow cannot read.
  openFile(payload);
  const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name + "." + type + ".json";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function Files({
  library,
  template,
  unsaved,
  close,
  load,
}: {
  library: Library;
  template: Template;
  unsaved: boolean;
  close: () => void;
  load: (l: Library) => void;
}) {
  const [preview, show] = useState<{ data: Portable; incoming: boolean }>();
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [catalog, setCatalog] = useState<string[]>();
  const [busy, setBusy] = useState("");
  const request = useRef<AbortController>();
  useEffect(() => () => request.current?.abort(), []);
  function leaveCatalog() {
    request.current?.abort();
    setCatalog(undefined);
    setBusy("");
    setError("");
  }
  async function browse(name?: string) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setError("");
    if (!name) setCatalog([]);
    setBusy(name ? "Loading template…" : "Loading templates…");
    const timer = window.setTimeout(() => {
      controller.abort();
      setBusy("");
      setError("GitHub took too long to respond. Try again or import a local file.");
    }, 15000);
    try {
      if (name) {
        const data = await loadTemplate(name, signal);
        if (!signal.aborted) show({ data, incoming: true });
      } else {
        const names = await listTemplates(signal);
        if (!signal.aborted) setCatalog(names);
      }
    } catch (e) {
      if (!signal.aborted)
        setError(
          e instanceof TypeError || e instanceof SyntaxError
            ? "Cannot reach the template library. Check your connection or import a local file."
            : (e as Error).message,
        );
    } finally {
      window.clearTimeout(timer);
      if (!signal.aborted) setBusy("");
    }
  }
  const draft = currentDraft(library);
  async function read(file: File) {
    setError("");
    try {
      if (file.size > limitBytes) throw Error("Choose a file of 8 MB or less.");
      const data = openFile(await file.text());
      show({ data, incoming: true });
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const t = preview && definitionOf(preview.data);
  return (
    <Modal
      title={
        preview
          ? preview.incoming
            ? "Import copy"
            : preview.data.kind === "session"
              ? "Export session"
              : "Share template"
          : catalog
            ? "Curated templates"
            : "Files"
      }
      onClose={close}
    >
      <div className="stack files">
        {preview && t ? (
          <>
            <h3>{t.name}</h3>
            <small>
              Revision {t.revision} · {t.sections.length} sections · {fieldsOf(t).length} fields
            </small>
            {catalog && (
              <div className="stack">
                {t.sections.map((section) => (
                  <div key={section.id}>
                    <strong>{section.name}</strong>
                    <p>
                      <small>{section.fields.map((field) => field.label).join(", ")}</small>
                    </p>
                  </div>
                ))}
              </div>
            )}
            {preview.data.kind === "session" ? (
              <p className="bad">
                This file includes the full session and its template, including private notes and
                player IDs. Share only with a trusted recipient.
              </p>
            ) : (
              <p>
                Includes template settings, rules, and saved defaults. Excludes session values,
                examples, rosters and private notes.
              </p>
            )}
            {preview.incoming && (
              <p>
                This creates an independent copy. Your existing templates and drafts stay available.
              </p>
            )}
            <details>
              <summary>Review file contents</summary>
              <pre>{JSON.stringify(preview.data, null, 2)}</pre>
            </details>
            <div className="bar">
              <button
                onClick={() => {
                  show(undefined);
                  setError("");
                }}
              >
                Back
              </button>
              {preview.incoming ? (
                <button className="accept" onClick={() => load(importCopy(library, preview.data))}>
                  Import copy
                </button>
              ) : (
                <button
                  className="accept"
                  onClick={() => {
                    try {
                      download(preview.data);
                      close();
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  Download file
                </button>
              )}
            </div>
          </>
        ) : catalog ? (
          <>
            <p>Choose a template to preview. Importing saves a separate copy on this device.</p>
            {catalog.map((name) => {
              const label = name.replace(/\.template\.json$/, "").replace(/[-_]/g, " ");
              return (
                <button
                  key={name}
                  className="bar"
                  disabled={!!busy}
                  onClick={() => void browse(name)}
                  aria-label={"Preview " + label}
                >
                  <strong>{label}</strong>
                  <span>Preview →</span>
                </button>
              );
            })}
            {busy && <p role="status">{busy}</p>}
            {!busy && !error && !catalog.length && <p>No curated templates are available yet.</p>}
            <small>
              <a href={catalogFolder} target="_blank" rel="noopener noreferrer">
                View folder on GitHub
              </a>
            </small>
            <div className="bar">
              <button onClick={leaveCatalog}>Back</button>
              {!busy && (
                <button onClick={() => void browse()}>
                  {error && !catalog.length ? "Retry" : "Refresh"}
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <p>
              Each browser and device keeps its own copies. Use files to back up or transfer your
              work.
            </p>
            <button
              disabled={unsaved}
              onClick={() => show({ data: shareTemplate(template), incoming: false })}
            >
              Share template
            </button>
            {unsaved ? (
              <small>Save the template in Designer before sharing it.</small>
            ) : (
              <small>
                {template.name} · revision {template.revision}
              </small>
            )}
            <button onClick={() => show({ data: sessionFile(draft), incoming: false })}>
              Export session
            </button>
            <small>
              {draft.template.name} · revision {draft.template.revision}
            </small>
            <input
              type="file"
              accept=".json,application/json"
              hidden
              ref={input}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void read(f);
              }}
            />
            <button onClick={() => input.current?.click()}>Import template or session</button>
            <button onClick={() => void browse()}>Browse curated templates</button>
            <small>From GitHub · Internet required to browse</small>
          </>
        )}
        {error && (
          <p className="bad" role="alert">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
