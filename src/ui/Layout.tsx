import { useState } from "react";
import { fieldsOf, blockSchema, type Template, type Block } from "../core/model.ts";
import { effectiveLayout } from "../core/references.ts";
import { DialogButton, Modal, Remove } from "./Controls.tsx";
import { Footer, Order, Select, TextBox, Check, reordered } from "./EditorControls.tsx";

const kinds = {
  field: "Field",
  heading: "Heading",
  text: "Text",
  break: "Blank line",
  divider: "Divider",
  total: "List total",
  code: "Code block",
};
type Props = { t: Template; commit: (next: Template) => void };
export function Layout({ t, commit }: Props) {
  const blocks = effectiveLayout(t);
  const [selected, select] = useState<Block>();
  const fields = fieldsOf(t).filter((f) => !f.private && f.style !== "hidden");
  const custom = t.layout !== null;
  function save(layout: Block[] | null) {
    commit({ ...t, layout });
  }
  function title(b: Block) {
    const name = fields.find((f) => f.id === b.source)?.label;
    return name ? (b.kind === "total" ? name + " total" : name) : b.text || kinds[b.kind];
  }
  const options = fields.filter((f) => selected?.kind !== "total" || f.kind === "calculated");
  return (
    <>
      <div className="bar">
        <h3>{custom ? "Custom order" : "Follow form order"}</h3>
        {custom ? (
          <button onClick={() => save(null)}>Reset to form order</button>
        ) : (
          <button onClick={() => save(blocks)}>Customize order</button>
        )}
      </div>
      <small>
        Fields use their message settings. Private and omitted fields stay out of this list.
      </small>
      <div>
        {blocks.map((b, i) => (
          <div className="line" key={b.id}>
            <DialogButton className="name grow" disabled={!custom} onClick={() => select(b)}>
              {title(b)}
            </DialogButton>
            <small>{kinds[b.kind]}</small>
            {custom && (
              <>
                <DialogButton onClick={() => select(b)}>Edit</DialogButton>
                <Order
                  name={title(b)}
                  index={i}
                  length={blocks.length}
                  move={(dest) => save(reordered(blocks, i, dest))}
                />
                <Remove
                  label={title(b)}
                  onClick={() => save(blocks.filter((x) => x.id !== b.id))}
                />
              </>
            )}
          </div>
        ))}
      </div>
      <DialogButton className="wide" onClick={() => select(blockSchema.parse({ kind: "text" }))}>
        + Add block
      </DialogButton>
      {selected && (
        <Modal title="Message block" onClose={() => select(undefined)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const updated = blocks.some((b) => b.id === selected.id)
                ? blocks.map((b) => (b.id === selected.id ? selected : b))
                : [...blocks, selected];
              save(updated);
              select(undefined);
            }}
          >
            <Select
              label="Block type"
              value={selected.kind}
              onChange={(kind) => select({ ...selected, kind, text: "", source: "" })}
            >
              {Object.entries(kinds).map(([k, v]) => (
                <option
                  key={k}
                  value={k}
                  disabled={
                    (k === "field" && !fields.length) ||
                    (k === "total" && !fields.some((f) => f.kind === "calculated"))
                  }
                >
                  {v}
                </option>
              ))}
            </Select>
            {["field", "total"].includes(selected.kind) ? (
              <label>
                Insert field
                <select
                  required
                  value={selected.source}
                  onChange={(e) => select({ ...selected, source: e.target.value })}
                >
                  <option value="">Choose…</option>
                  {options.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              ["heading", "text", "code"].includes(selected.kind) && (
                <TextBox
                  label="Text"
                  value={selected.text}
                  required
                  lines
                  limit={2000}
                  onChange={(text) => select({ ...selected, text })}
                />
              )
            )}
            {["text", "field", "total"].includes(selected.kind) && (
              <>
                <Select
                  label="Emphasis"
                  value={selected.emphasis}
                  items={{ none: "None", bold: "Bold", italic: "Italic" }}
                  onChange={(emphasis) => select({ ...selected, emphasis })}
                />
                <Check
                  label="No blank line before this block"
                  checked={selected.tight}
                  onChange={(tight) => select({ ...selected, tight })}
                />
              </>
            )}
            <Footer cancel={() => select(undefined)} />
          </form>
        </Modal>
      )}
    </>
  );
}
