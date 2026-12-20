import { useState } from "react";
import { fieldsOf, makeDraft, type Draft, type Template } from "../core/model.ts";
import { draftName } from "../core/library.ts";
import { Modal, Remove } from "./Controls.tsx";
import { Check, Footer } from "./EditorControls.tsx";

export function NewSession({
  draft,
  current,
  start,
  close,
}: {
  draft: Draft;
  current: Template;
  start: (d: Draft) => void;
  close: () => void;
}) {
  const [roster, carryRoster] = useState(false);
  const [campaign, carryCampaign] = useState(false);
  const fields = fieldsOf(current);
  return (
    <Modal title="New session" onClose={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          start(makeDraft(current, draft, { roster, campaign }));
        }}
      >
        <p>
          Start a new session with {current.name} (revision {current.revision}). Your current
          session stays in Drafts.
        </p>
        {fields.some((f) => f.carry && f.kind === "text") && (
          <Check label="Reuse campaign information" checked={campaign} onChange={carryCampaign} />
        )}
        {fields.some((f) => f.kind === "players") && (
          <Check label="Reuse roster" checked={roster} onChange={carryRoster} />
        )}
        <Footer cancel={close} submit="Start session" />
      </form>
    </Modal>
  );
}
export function Drafts({
  list,
  active,
  resume,
  remove,
  close,
}: {
  list: Draft[];
  active: string;
  resume: (d: Draft) => void;
  remove: (id: string) => void;
  close: () => void;
}) {
  return (
    <Modal title="Session drafts" onClose={close}>
      <div className="stack drafts">
        {list.map((d) => (
          <div className="line" key={d.id}>
            <div className="grow">
              <strong>{draftName(d)}</strong>
              <small>
                {d.template.name} · rev. {d.template.revision}
              </small>
              <small>{new Date(d.updated).toLocaleString()}</small>
            </div>
            {active === d.id ? (
              <small>Current</small>
            ) : (
              <>
                <button aria-label={"Resume " + draftName(d)} onClick={() => resume(d)}>
                  Resume
                </button>
                <Remove
                  label={draftName(d)}
                  onClick={() => {
                    if (confirm("Delete this session draft?")) remove(d.id);
                  }}
                />
              </>
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}
