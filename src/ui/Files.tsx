import { useRef, useState } from "react";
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
