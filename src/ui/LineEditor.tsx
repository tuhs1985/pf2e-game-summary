import { useEffect, useRef, useState } from "react";
import {
  blockSchema,
  fieldsOf,
  kindLabels,
  type Block,
  type Template,
  type Answers,
  type Field,
} from "../core/model.ts";
import { evaluate } from "../core/evaluate.ts";
import { message } from "../core/message.ts";
import { Modal, Remove } from "./Controls.tsx";
import {
  Check,
  Footer,
  Order,
  Select,
  TextBox,
  reordered,
} from "./EditorControls.tsx";
import { Grip, ReorderList, ReorderRow } from "./Reorder.tsx";
import { Preview } from "./Preview.tsx";

const separators = new Map([
  [" ", "Space"],
  [", ", "Comma (,)"],
  [" | ", "Pipe (|)"],
  [" / ", "Slash (/)"],
  [" — ", "Dash (—)"],
  ["", "None"],
  [": ", "Colon (:)"],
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
        value={custom ? "custom" : value}
        onChange={(s) => {
          setCustom(s === "custom");
          change(s === "custom" ? "" : s);
        }}
      >
        {[...separators].map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
        <option value="custom">Custom</option>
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

const examples: Record<Field["kind"], string> = {
  text: "River crossing",
  paragraph: "We reached the far shore.",
  number: "4",
  date: "2026-12-31",
  toggle: "Checked",
  choice: "Exploration",
  multi: "Social, Combat",
  link: "https://example.org",
  mention: "@Player",
  instruction: "Remember to log rewards",
  group: "Rope — 50 ft",
  players: "Ellis",
  awards: "2 Ribbons",
  calculated: "Encounter +80 XP",
  links: "Healing potion",
  formula: "12.5",
};
const standalone = (f: Field) =>
  f.title || ["title", "quote", "code"].includes(f.style);
const newPart = (kind: "field" | "text"): Block =>
  blockSchema.parse({ kind, ...(kind === "field" ? { partLabel: "" } : {}) });
type Props = {
  t: Template;
  values: Answers;
  original: Block[];
  apply: (row: Block[]) => void;
  close: () => void;
};
export function LineEditor({ t, values, original, apply, close }: Props) {
  const [parts, setParts] = useState(() =>
    original.length ? original : [newPart("field")],
  );
  const [open, setOpen] = useState(parts[0].id);
  const [line, setLine] = useState<Block["line"]>(
    original.length ? original[0].line : {},
  );
  const [auto, suggest] = useState(!original.length);
  const [tight, setTight] = useState(original[0]?.tight ?? false);
  const [missing, omit] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const fields = fieldsOf(t).filter((f) => !f.private && f.style !== "hidden");
  const source = (p: Block) => fields.find((f) => f.id === p.source);
  const name = (p: Block) =>
    p.kind === "text"
      ? p.text || "Text"
      : (source(p)?.label || "Choose field") +
        (p.kind === "total" ? " total" : "");
  const single = parts.some((part) => {
    const field = source(part);
    return part.kind === "field" && field && standalone(field);
  });
  const updateLine = (patch: Block["line"]) => setLine({ ...line, ...patch });
  useEffect(() => {
    const node = form.current?.querySelector<HTMLElement>(
      ".part-editor select,.part-editor input",
    );
    node?.focus();
  }, [open]);
  function change(next: Block[]) {
    if (missing && !next.some((p) => p.source === missing)) omit("");
    if (next.every((p) => p.kind === "text") && line?.when)
      setLine({ ...line, when: "always" });
    if (auto)
      setLine((prev) => ({ ...prev, label: source(next[0])?.label ?? "" }));
    setParts(next);
  }
  function patch(id: string, changes: Partial<Block>) {
    change(parts.map((p) => (p.id === id ? { ...p, ...changes } : p)));
  }
  function move(i: number, j: number) {
    change(reordered(parts, i, j));
  }
  function add(kind: "field" | "text") {
    setLine((prev) => prev ?? {});
    const p = newPart(kind);
    change(
      parts.length === 1 && !parts[0].source && !parts[0].text
        ? [p]
        : [...parts, p],
    );
    setOpen(p.id);
  }
  function remove(i: number) {
    const next = parts.filter((_, index) => index !== i);
    if (!next.length) next.push(newPart("field"));
    change(next);
    if (open === parts[i].id) setOpen(next[Math.min(i, next.length - 1)].id);
  }
  // A separator travels with its part, even when temporarily moved to the front.
  const row = parts.map((p, i) => {
    const { line: oldLine, hidden, joinBefore, leadingSeparator, ...rest } = p;
    const sep = joinBefore ?? leadingSeparator;
    // Keep orphaned legacy joins intact until the user explicitly moves that part.
    if (i === 0 && original[0]?.id === p.id && joinBefore !== undefined)
      return { ...p, line, tight };
    if (i === 0)
      return {
        ...rest,
        tight,
        ...(original[0]?.hidden ? { hidden: true } : {}),
        ...(line ? { line } : {}),
        ...(sep !== undefined ? { leadingSeparator: sep } : {}),
      };
    return { ...rest, joinBefore: sep ?? " " };
  });
  const incomplete = parts.some((p) =>
    p.kind === "text" ? !p.text.trim() : !source(p),
  );
  const sample = { ...t, layout: row.map((p) => ({ ...p, hidden: false })) };
  const evaluation = evaluate(sample, values);
  const issue = incomplete
    ? "Choose a field or enter text for each part."
    : evaluation.problems[0];
  // Simulate omission without modifying the actual answers or their defaults.
  const active = { ...evaluation.active };
  if (missing) delete active[missing];
  const output = issue
    ? ""
    : message(sample, values, "discord", { ...evaluation, active });
  const selected = fields.filter((f) => parts.some((p) => p.source === f.id));
  return (
    <Modal title={original.length ? "Edit line" : "Add line"} onClose={close}>
      <form
        ref={form}
        className="stack composer"
        onSubmit={(e) => {
          e.preventDefault();
          if (!issue) apply(row);
        }}
      >
        <TextBox
          label="Line label"
          value={line?.label ?? ""}
          hint="Optional"
          onChange={(label) => {
            suggest(false);
            updateLine({ label });
          }}
        />
        <ReorderList
          label="Line parts"
          ids={parts.map((p) => p.id)}
          move={move}
        >
          {parts.map((p, i) => {
            const field = source(p),
              text = p.kind === "text",
              total = p.kind === "total";
            const title = name(p),
              expanded = open === p.id;
            const toggle = () => setOpen(expanded ? "" : p.id);
            return (
              <ReorderRow id={p.id} index={i} key={p.id}>
                <div className="line">
                  <Grip name={title} />
                  <button
                    type="button"
                    className="name grow"
                    aria-expanded={expanded}
                    onClick={toggle}
                  >
                    {title}
                  </button>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={toggle}
                  >
                    {expanded ? "Collapse" : "Edit"}
                  </button>
                  <Order
                    name={title}
                    index={i}
                    length={parts.length}
                    move={(j) => move(i, j)}
                  />
                  <Remove label={title} onClick={() => remove(i)} />
                </div>
                {expanded && (
                  <div className="part-editor stack">
                    {text ? (
                      <TextBox
                        label="Text"
                        limit={2000}
                        value={p.text}
                        onChange={(v) => patch(p.id, { text: v })}
                      />
                    ) : (
                      <>
                        <Select
                          label="Field"
                          value={p.source}
                          onChange={(id) =>
                            patch(p.id, { source: id, kind: "field" })
                          }
                        >
                          <option value="">Choose field</option>
                          {t.sections.map((section) => {
                            const options = section.fields.filter(
                              (f) =>
                                fields.includes(f) &&
                                (parts.length === 1 ||
                                  !standalone(f) ||
                                  f.id === p.source),
                            );
                            return options.length ? (
                              <optgroup key={section.id} label={section.name}>
                                {options.map((f) => (
                                  <option key={f.id} value={f.id}>
                                    {f.label}
                                  </option>
                                ))}
                              </optgroup>
                            ) : null;
                          })}
                        </Select>
                        {field && (
                          <>
                            <small>
                              {field.help || kindLabels[field.kind]} ·{" "}
                              {(!evaluation.problems.length &&
                                message(
                                  {
                                    ...t,
                                    layout: [
                                      {
                                        ...p,
                                        joinBefore: undefined,
                                        line: undefined,
                                      },
                                    ],
                                  },
                                  values,
                                  "plain",
                                  evaluation,
                                )) ||
                                field.example ||
                                examples[field.kind]}{" "}
                              ·{" "}
                              {field.showEmpty
                                ? "Shows its empty placeholder when blank."
                                : field.fallback
                                  ? "Uses its fallback when blank."
                                  : "Omitted when blank."}
                            </small>
                            {field.kind === "calculated" && (
                              <Check
                                label="List total only"
                                checked={total}
                                onChange={(v) =>
                                  patch(p.id, { kind: v ? "total" : "field" })
                                }
                              />
                            )}
                          </>
                        )}
                      </>
                    )}
                    <details>
                      <summary>Formatting</summary>
                      {!text && (
                        <TextBox
                          label="Field label"
                          hint={
                            p.partLabel === undefined
                              ? "Use form formatting"
                              : "Optional"
                          }
                          value={p.partLabel ?? ""}
                          onChange={(v) => patch(p.id, { partLabel: v })}
                        />
                      )}
                      <div className="row">
                        <TextBox
                          label="Before"
                          value={p.before ?? ""}
                          onChange={(v) => patch(p.id, { before: v })}
                        />
                        <TextBox
                          label="After"
                          value={p.after ?? ""}
                          onChange={(v) => patch(p.id, { after: v })}
                        />
                      </div>
                      {i > 0 && (
                        <Separator
                          value={p.joinBefore ?? p.leadingSeparator ?? " "}
                          change={(v) => patch(p.id, { joinBefore: v })}
                        />
                      )}
                      <Select
                        label="Emphasis"
                        value={p.emphasis}
                        items={{ none: "None", bold: "Bold", italic: "Italic" }}
                        onChange={(v) => patch(p.id, { emphasis: v })}
                      />
                    </details>
                  </div>
                )}
              </ReorderRow>
            );
          })}
        </ReorderList>
        {single ? (
          <small>Titles, quotes and code use their own line.</small>
        ) : (
          <nav className="row">
            <button type="button" onClick={() => add("field")}>
              + Field
            </button>
            <button type="button" onClick={() => add("text")}>
              + Text
            </button>
          </nav>
        )}
        <details>
          <summary>Line formatting</summary>
          <Select
            label="Display"
            value={line?.display ?? "normal"}
            items={{
              normal: "Normal",
              bold: "Bold",
              italic: "Italic",
              heading: "Heading",
              quote: "Quote",
            }}
            onChange={(display) => updateLine({ display })}
          />
          <Check
            label="Blank line before"
            checked={!tight}
            onChange={(v) => {
              setTight(!v);
              updateLine({});
            }}
          />
          {selected.length > 0 && (
            <Select
              label="Show when"
              value={line?.when ?? "always"}
              items={{
                always: "Always",
                any: "Any field has output",
                all: "All fields have output",
              }}
              onChange={(when) => updateLine({ when })}
            />
          )}
        </details>
        <div className="line-sample">
          <strong>Live example</strong>
          {selected.length > 0 && (
            <Select label="Example" value={missing} onChange={omit}>
              <option value="">Current sample</option>
              {selected.map((f) => (
                <option key={f.id} value={f.id}>
                  Without {f.label}
                </option>
              ))}
            </Select>
          )}
          <div aria-live="polite">
            {issue ? (
              <small>{issue}</small>
            ) : output ? (
              <Preview content={output} />
            ) : (
              <small>Hidden for this sample.</small>
            )}
          </div>
        </div>
        <Footer cancel={close} submit="Apply" disabled={!!issue} />
      </form>
    </Modal>
  );
}
