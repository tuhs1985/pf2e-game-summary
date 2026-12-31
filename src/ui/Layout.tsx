import { useState } from "react";
import {
  fieldsOf,
  blockSchema,
  uid,
  type Template,
  type Block,
  type Answers,
} from "../core/model.ts";
import { messageRows, isPart } from "../core/lines.ts";
import { DialogButton, Modal, Remove } from "./Controls.tsx";
import {
  Footer,
  Order,
  Select,
  TextBox,
  reordered,
} from "./EditorControls.tsx";
import { Grip, ReorderList, ReorderRow } from "./Reorder.tsx";
import { LineEditor } from "./LineEditor.tsx";

const special = {
  heading: "Heading",
  text: "Multiline text",
  break: "Blank line",
  divider: "Divider",
  code: "Code block",
};
const kinds = { ...special, field: "Field", total: "List total" };
type Props = { t: Template; values: Answers; commit: (next: Template) => void };
export function Layout({ t, values, commit }: Props) {
  const rows = messageRows(t);
  const [editing, edit] = useState<number>();
  const [block, setBlock] = useState<Block>();
  const custom = t.layout !== null;
  const fields = fieldsOf(t).filter((f) => !f.private && f.style !== "hidden");
  function name(b: Block) {
    const field = fields.find((f) => f.id === b.source);
    return field
      ? field.label + (b.kind === "total" ? " total" : "")
      : b.text || kinds[b.kind];
  }
  function save(next: Block[][] | null) {
    commit({ ...t, layout: next?.flat() ?? null });
  }
  function close() {
    edit(undefined);
    setBlock(undefined);
  }
  function apply(row: Block[]) {
    const next = rows.slice();
    next.splice(editing ?? rows.length, 1, row);
    save(next);
    close();
    requestAnimationFrame(() => {
      const target = document.querySelector<HTMLButtonElement>(
        '[aria-label="Message blocks"] [data-reorder-row="' +
          row[0].id +
          '"] .name',
      );
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "nearest" });
    });
  }
  function move(i: number, j: number) {
    if (custom) save(reordered(rows, i, j));
  }
  function duplicate(i: number) {
    const next = rows.slice();
    next.splice(
      i + 1,
      0,
      rows[i].map((b) => ({ ...b, id: uid() })),
    );
    save(next);
  }
  return (
    <>
      <div className="bar">
        <h3>{custom ? "Custom order" : "Follow form order"}</h3>
        {custom ? (
          <button onClick={() => save(null)}>Reset to form order</button>
        ) : (
          <button onClick={() => save(rows)}>Customize order</button>
        )}
      </div>
      <small>
        {custom
          ? "Edit a line to combine fields and text. Reset restores form order and spacing."
          : "Choose Customize order to edit lines. Adding a line also switches to custom order."}
      </small>
      <ReorderList
        label="Message blocks"
        ids={rows.map((r) => r[0].id)}
        move={move}
      >
        {rows.map((row, i) => {
          const b = row[0],
            title = b.line?.label || row.map(name).join(" · ");
          const regular =
            isPart(b) && !(b.kind === "text" && /[\r\n]/.test(b.text.trim()));
          const open = () => {
            edit(i);
            if (!regular) setBlock(b);
          };
          return (
            <ReorderRow
              className="line message-row"
              key={b.id}
              id={b.id}
              index={i}
            >
              {custom && <Grip name={title} />}
              {custom && regular && (
                <input
                  type="checkbox"
                  aria-label={"Show " + title}
                  checked={!b.hidden}
                  onChange={(e) => {
                    const next = rows.slice();
                    next[i] = [
                      { ...b, hidden: e.target.checked ? undefined : true },
                      ...row.slice(1),
                    ];
                    save(next);
                  }}
                />
              )}
              <DialogButton
                className="name grow"
                disabled={!custom}
                onClick={open}
              >
                {title}
              </DialogButton>
              {!custom && i > 0 && (
                <label className="check">
                  <input
                    type="checkbox"
                    aria-label={"No blank line before " + title}
                    checked={b.tight}
                    onChange={(e) => {
                      const next = structuredClone(t);
                      fieldsOf(next).find((f) => f.id === b.source)!.tight =
                        e.target.checked;
                      commit(next);
                    }}
                  />
                  No blank line
                </label>
              )}
              {custom && (
                <>
                  <small>
                    {row.length > 1
                      ? row.length + " parts"
                      : b.kind === "text"
                        ? "Text"
                        : kinds[b.kind]}
                  </small>
                  <DialogButton onClick={open}>Edit</DialogButton>
                  <button
                    type="button"
                    aria-label={"Duplicate " + title}
                    title="Duplicate"
                    onClick={() => duplicate(i)}
                  >
                    ⧉
                  </button>
                  <Order
                    name={title}
                    index={i}
                    length={rows.length}
                    move={(j) => move(i, j)}
                  />
                  <Remove
                    label={title}
                    onClick={() => save(rows.filter((_, index) => index !== i))}
                  />
                </>
              )}
            </ReorderRow>
          );
        })}
      </ReorderList>
      <div className="row line-add">
        <DialogButton onClick={() => edit(rows.length)}>
          + Add line
        </DialogButton>
        <DialogButton
          onClick={() => setBlock(blockSchema.parse({ kind: "heading" }))}
        >
          + Add special block
        </DialogButton>
      </div>
      {editing !== undefined && !block && (
        <LineEditor
          t={t}
          values={values}
          original={rows[editing] ?? []}
          close={close}
          apply={apply}
        />
      )}
      {block && (
        <Modal title="Special block" onClose={close}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              apply([block]);
            }}
          >
            <Select
              label="Block type"
              items={special}
              value={block.kind}
              onChange={(kind) => setBlock({ ...block, kind })}
            />
            {["heading", "text", "code"].includes(block.kind) && (
              <TextBox
                label="Text"
                value={block.text}
                required
                lines
                limit={2000}
                onChange={(text) => setBlock({ ...block, text })}
              />
            )}
            {block.kind === "text" && (
              <Select
                label="Emphasis"
                value={block.emphasis}
                items={{ none: "None", bold: "Bold", italic: "Italic" }}
                onChange={(emphasis) => setBlock({ ...block, emphasis })}
              />
            )}
            <Footer cancel={close} submit="Apply" />
          </form>
        </Modal>
      )}
    </>
  );
}
