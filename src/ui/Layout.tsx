import { useState } from "react";
import {
  fieldsOf,
  blockSchema,
  type Template,
  type Block,
} from "../core/model.ts";
import { effectiveLayout } from "../core/references.ts";
import { DialogButton, Modal, Remove } from "./Controls.tsx";
import {
  Footer,
  Order,
  Select,
  TextBox,
  Check,
  reordered,
} from "./EditorControls.tsx";
import { Grip, ReorderList, ReorderRow } from "./Reorder.tsx";

const kinds = {
  field: "Field",
  heading: "Heading",
  text: "Text",
  break: "Blank line",
  divider: "Divider",
  total: "List total",
  code: "Code block",
};
const separators = new Map([
  [" ", "Space"],
  [", ", "Comma (,)"],
  [" | ", "Pipe (|)"],
  [" / ", "Slash (/)"],
  [" — ", "Dash (—)"],
]);

function Separator({
  value,
  change,
}: {
  value: string;
  change: (s: string) => void;
}) {
  const [custom, setCustom] = useState(!separators.has(value));
  return (
    <>
      <Select
        label="Separator"
        value={custom ? "" : value}
        onChange={(s) => {
          setCustom(!s);
          change(s);
        }}
      >
        {[...separators].map(([s, label]) => (
          <option key={s} value={s}>
            {label}
          </option>
        ))}
        <option value="">Custom</option>
      </Select>
      {custom && (
        <TextBox
          label="Custom separator"
          hint="Include any spaces"
          value={value}
          limit={40}
          onChange={change}
        />
      )}
    </>
  );
}
type Props = { t: Template; commit: (next: Template) => void };
export function Layout({ t, commit }: Props) {
  const blocks = effectiveLayout(t);
  const [selected, select] = useState<Block>();
  const fields = fieldsOf(t).filter((f) => !f.private && f.style !== "hidden");
  const custom = t.layout !== null;
  function save(layout: Block[] | null) {
    commit({ ...t, layout });
  }
  function setFormSpacing(id: string, tight: boolean) {
    const next = structuredClone(t);
    const field = fieldsOf(next).find((f) => f.id === id);
    if (field) {
      field.tight = tight;
      commit(next);
    }
  }
  function inlineable(b: Block) {
    if (b.kind === "text") return !/[\r\n]/.test(b.text.trim());
    if (b.kind === "total") return true;
    const f = fields.find((field) => field.id === b.source);
    return (
      b.kind === "field" &&
      f &&
      !f.title &&
      !["title", "quote", "code"].includes(f.style)
    );
  }
  function previous(b: Block) {
    const index = blocks.findIndex((block) => block.id === b.id);
    return blocks[(index < 0 ? blocks.length : index) - 1];
  }
  function canJoin(b: Block) {
    const prior = previous(b);
    return prior && inlineable(prior) && inlineable(b);
  }
  const prior = selected && previous(selected);
  function title(b: Block) {
    const name = fields.find((f) => f.id === b.source)?.label;
    return name
      ? b.kind === "total"
        ? name + " total"
        : name
      : b.text || kinds[b.kind];
  }
  const options = fields.filter(
    (f) => selected?.kind !== "total" || f.kind === "calculated",
  );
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
        {custom
          ? "Edit a block to change its spacing. Reset restores the form’s original spacing."
          : "Select No blank line to start a field directly below the previous one. Customize order to join fields on one line."}
      </small>
      <ReorderList
        label="Message blocks"
        ids={blocks.map((b) => b.id)}
        move={(from, to) => {
          if (custom) save(reordered(blocks, from, to));
        }}
      >
        {blocks.map((b, i) => (
          <ReorderRow className="line" key={b.id} id={b.id} index={i}>
            {custom && <Grip name={title(b)} />}
            <DialogButton
              className="name grow"
              disabled={!custom}
              onClick={() => select(b)}
            >
              {title(b)}
            </DialogButton>
            {!custom && i > 0 && (
              <label className="check">
                <input
                  type="checkbox"
                  aria-label={"No blank line before " + title(b)}
                  checked={b.tight}
                  onChange={(e) => setFormSpacing(b.source, e.target.checked)}
                />
                No blank line
              </label>
            )}
            {custom && (
              <small>
                {b.joinBefore !== undefined && canJoin(b)
                  ? "Same line"
                  : kinds[b.kind]}
              </small>
            )}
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
          </ReorderRow>
        ))}
      </ReorderList>
      <DialogButton
        className="wide"
        onClick={() => select(blockSchema.parse({ kind: "text" }))}
      >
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
              onChange={(kind) =>
                select({
                  ...selected,
                  kind,
                  text: "",
                  source: "",
                  joinBefore: undefined,
                })
              }
            >
              {Object.entries(kinds).map(([k, v]) => (
                <option
                  key={k}
                  value={k}
                  disabled={
                    (k === "field" && !fields.length) ||
                    (k === "total" &&
                      !fields.some((f) => f.kind === "calculated"))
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
                  onChange={(e) =>
                    select({ ...selected, source: e.target.value })
                  }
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
                {canJoin(selected) && (
                  <Check
                    label="Same line as previous block"
                    checked={selected.joinBefore !== undefined}
                    onChange={(on) =>
                      select({ ...selected, joinBefore: on ? " " : undefined })
                    }
                  />
                )}
                {selected.joinBefore !== undefined && canJoin(selected) ? (
                  <Separator
                    value={selected.joinBefore}
                    change={(joinBefore) => select({ ...selected, joinBefore })}
                  />
                ) : prior && prior.kind !== "break" ? (
                  <Check
                    label="No blank line before this block"
                    checked={selected.tight}
                    onChange={(tight) => select({ ...selected, tight })}
                  />
                ) : null}
              </>
            )}
            <Footer cancel={() => select(undefined)} />
          </form>
        </Modal>
      )}
    </>
  );
}
