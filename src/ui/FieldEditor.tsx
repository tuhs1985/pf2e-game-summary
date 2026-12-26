import { useState } from "react";
import {
  makeColumn,
  makeField,
  kindLabels,
  isList,
  usesSet,
  fieldsOf,
  templateSchema,
  type Kind,
  type Field,
  type Template,
  type ChoiceSet,
  type Column,
  type Section,
} from "../core/model.ts";
import { validateTemplate } from "../core/references.ts";
import { Modal, Remove, Control, optionsFor } from "./Controls.tsx";
import {
  TextBox,
  Check,
  Select,
  Footer,
  Order,
  reordered,
} from "./EditorControls.tsx";
import {
  ChoiceEditor,
  blankSet,
  FormulaEditor,
  RuleEditor,
  startTerm,
} from "./Pickers.tsx";
import { Grip, ReorderList, ReorderRow } from "./Reorder.tsx";

type EditorProps = {
  t: Template;
  section: Section;
  original?: Field;
  close: () => void;
  commit: (t: Template) => void;
  remove: (ids: string[]) => string;
};
type EditProps = {
  f: Field;
  t: Template;
  patch: (p: Partial<Field>) => void;
  sets: (s: ChoiceSet[]) => void;
};

function Columns({ f, t, patch, sets }: EditProps) {
  function update(col: Column, p: Partial<Column>) {
    patch({
      columns: f.columns.map((c) => (c.id === col.id ? { ...c, ...p } : c)),
    });
  }
  return (
    <fieldset className="stack">
      <legend>Row fields</legend>
      <Check
        label="Single record"
        checked={f.single}
        onChange={(single) => patch({ single })}
      />
      <ReorderList
        label="Row columns"
        ids={f.columns.map((c) => c.id)}
        move={(from, to) => patch({ columns: reordered(f.columns, from, to) })}
      >
        {f.columns.map((c, i) => (
          <ReorderRow className="step" key={c.id} id={c.id} index={i}>
            <div className="bar">
              <Grip name={"column " + (i + 1)} />
              <strong>Column {i + 1}</strong>
              <nav>
                <Order
                  name={"column " + (i + 1)}
                  index={i}
                  length={f.columns.length}
                  move={(index) =>
                    patch({ columns: reordered(f.columns, i, index) })
                  }
                />
                {f.columns.length > 1 && (
                  <Remove
                    label={"column " + (i + 1)}
                    onClick={() =>
                      patch({ columns: f.columns.filter((x) => x.id !== c.id) })
                    }
                  />
                )}
              </nav>
            </div>
            <TextBox
              label={"Column " + (i + 1) + " label"}
              value={c.label}
              required
              onChange={(label) => update(c, { label })}
            />
            <Select
              label={"Column " + (i + 1) + " type"}
              value={c.kind}
              items={{
                text: "Text",
                paragraph: "Paragraph",
                date: "Date",
                number: "Number",
                toggle: "Checkbox",
                link: "Link",
                choice: "Dropdown",
                mention: "Discord mention",
              }}
              onChange={(kind) => {
                let setId = "";
                if (kind === "choice") {
                  const set = blankSet();
                  sets([...t.choices, set]);
                  setId = set.id;
                }
                update(c, { kind, setId, example: "", initial: "" });
              }}
            />
            <Check
              label={"Require column " + (i + 1)}
              checked={c.required}
              onChange={(required) => update(c, { required })}
            />
            {c.kind === "choice" && (
              <ChoiceEditor
                sets={t.choices}
                name={c.label}
                setId={c.setId}
                change={(setId, s) => {
                  sets(s);
                  if (setId !== c.setId)
                    update(c, { setId, initial: "", example: "" });
                }}
              />
            )}
            <details>
              <summary>Column details</summary>
              <TextBox
                label="Help"
                value={c.help}
                onChange={(help) => update(c, { help })}
              />
              <TextBox
                label="Placeholder"
                value={c.placeholder}
                onChange={(placeholder) => update(c, { placeholder })}
              />
              <Defaults
                f={c}
                t={t}
                patch={(p) => update(c, p)}
                privateField={f.private}
              />
            </details>
          </ReorderRow>
        ))}
      </ReorderList>
      <button
        type="button"
        onClick={() =>
          patch({
            columns: [...f.columns, { ...makeColumn("Column"), label: "" }],
          })
        }
      >
        + Add column
      </button>
      <Check
        label="Child entries"
        checked={f.nested}
        onChange={(nested) => patch({ nested })}
      />
      {f.nested && (
        <TextBox
          label="Child label"
          value={f.nestedLabel}
          required
          onChange={(nestedLabel) => patch({ nestedLabel })}
        />
      )}
      <TextBox
        label="Between columns"
        value={f.separator}
        onChange={(separator) => patch({ separator })}
      />
      <Check
        label="Emphasize first column with heading emoji"
        checked={f.badge}
        onChange={(badge) => patch({ badge })}
      />
      {f.badge && (
        <TextBox
          label="Fallback for empty first column"
          value={f.fallback}
          onChange={(fallback) => patch({ fallback })}
        />
      )}
    </fieldset>
  );
}
function Defaults({
  f,
  t,
  patch,
  privateField,
}: {
  f: Column | Field;
  t: Template;
  patch: (p: Partial<Pick<Field, "initial" | "example">>) => void;
  privateField: boolean;
}) {
  return (
    <>
      {(["initial", "example"] as const).map((k) => {
        const title = k === "example" ? "Preview example" : "Default value";
        const options = optionsFor(t, f.setId);
        const change = (value: string) => patch({ [k]: value });
        if (privateField || f.kind === "mention") return null;
        if (f.kind === "multi") {
          const selected = f[k].split(",").filter(Boolean);
          return (
            <fieldset key={k}>
              <legend>{title}</legend>
              {options.map((o) => (
                <Check
                  label={o.label}
                  key={o.id}
                  checked={selected.includes(o.id)}
                  onChange={(yes) =>
                    change(
                      (yes
                        ? [...selected, o.id]
                        : selected.filter((id) => id !== o.id)
                      ).join(","),
                    )
                  }
                />
              ))}
            </fieldset>
          );
        }
        return (
          <label key={k}>
            {title}
            <Control
              id={k + f.id}
              label={title}
              value={f[k]}
              kind={f.kind}
              placeholder={
                f.kind === "choice" && k === "initial" && options.length
                  ? "First choice (" + options[0].label + ")"
                  : undefined
              }
              options={options}
              onChange={change}
            />
            {f.kind === "date" && k === "initial" && !f.initial && (
              <small>Leave blank to use today’s date.</small>
            )}
          </label>
        );
      })}
    </>
  );
}
function ListOptions({ f, t, patch, sets }: EditProps) {
  function box(k: keyof Field, label: string, required = false) {
    return (
      <TextBox
        label={label}
        value={String(f[k])}
        required={required}
        onChange={(v) => patch({ [k]: v })}
      />
    );
  }
  function check(k: keyof Field, label: string) {
    return (
      <Check
        label={label}
        checked={!!f[k]}
        onChange={(v) => patch({ [k]: v })}
      />
    );
  }
  return (
    <>
      {!f.single && box("addLabel", "Add button text", true)}
      {f.kind === "group" && <Columns f={f} t={t} patch={patch} sets={sets} />}
      {["players", "links", "calculated"].includes(f.kind) && (
        <div className="row">
          {box("nameLabel", "Name label", true)}
          {box("valueLabel", "Value label", true)}
        </div>
      )}
      {f.kind === "calculated" && (
        <fieldset className="stack">
          <legend>Amounts and adjustments</legend>
          {box("unit", "Unit")}
          {check("positive", "Allow bonuses")}
          {f.positive && box("bonus", "Bonus label", true)}
          {check("negative", "Allow deductions")}
          {f.negative && box("deduction", "Deduction label", true)}
          {check("decimals", "Allow decimals")}
          {check("subtotals", "Show subtotals")}
          {check("total", "Show grand total")}
          {check("diff", "Discord diff formatting")}
        </fieldset>
      )}
      {f.kind === "links" && (
        <>
          {check("linkRequired", "Require link")}
          {check("quantity", "Include quantity")}
          {check("suppress", "Suppress Discord link previews")}
        </>
      )}
      {check("intro", "Include statement")}
      {f.intro && (
        <>
          {box("introLabel", "Statement label", true)}
          {box("introHint", "Statement placeholder")}
        </>
      )}
    </>
  );
}

function outputOptions(f: Field, patch: (p: Partial<Field>) => void) {
  return (
    <details>
      <summary>Message formatting</summary>
      <Select
        label="Display as"
        value={f.style}
        onChange={(style: Field["style"]) => patch({ style })}
        items={{
          label: "Label and value",
          body: "Value only",
          bold: "Bold",
          italic: "Italic",
          ...(f.kind === "paragraph" ? { quote: "Quote (> text)" } : {}),
          code: "Code block",
          hidden: "Omit from post",
        }}
      />
      {f.style !== "hidden" && (
        <>
          {f.style === "quote" || f.style === "code" ? (
            <small>
              Quotes and code blocks use their own lines and cannot be titles.
            </small>
          ) : (
            <Check
              label="Title"
              checked={!!f.title}
              onChange={(title) => patch({ title })}
            />
          )}
          {f.style === "label" && (
            <TextBox
              label="Printed heading"
              value={f.printLabel}
              hint={f.label}
              onChange={(printLabel) => patch({ printLabel })}
            />
          )}
          <TextBox
            label="Before text"
            hint="The party earned "
            value={f.beforeText ?? ""}
            onChange={(beforeText) => patch({ beforeText })}
          />
          <TextBox
            label="After text"
            hint=" XP each."
            value={f.afterText ?? ""}
            onChange={(afterText) => patch({ afterText })}
          />
          <small>Include spaces around the value where needed.</small>
          {(f.style === "label" || f.badge) && (
            <TextBox
              label="Heading emoji"
              value={f.emoji}
              onChange={(emoji) => patch({ emoji })}
            />
          )}
          {f.kind !== "instruction" && (
            <Check
              label="Always show when empty"
              checked={
                f.showEmpty ?? (f.kind === "text" && !!f.fallback.trim())
              }
              onChange={(showEmpty) => patch({ showEmpty })}
            />
          )}
          {f.kind === "text" && (
            <TextBox
              label="Fallback text"
              value={f.fallback}
              onChange={(fallback) =>
                patch({
                  fallback,
                  showEmpty: fallback.trim() ? true : undefined,
                })
              }
            />
          )}
          {f.showEmpty && f.kind !== "text" && f.kind !== "instruction" && (
            <TextBox
              label="Text when empty"
              value={f.emptyText ?? ""}
              hint="Leave blank for the heading only"
              onChange={(emptyText) => patch({ emptyText })}
            />
          )}
          {isList(f.kind) && (
            <Select
              label="List format"
              value={f.listFormat}
              items={{
                plain: "Plain",
                numbered: "Numbered",
                bullets: "Bullets",
                ...(f.kind === "players" || f.kind === "group"
                  ? { inline: "Inline (comma-separated)" }
                  : {}),
              }}
              onChange={(listFormat) => patch({ listFormat })}
            />
          )}
        </>
      )}
    </details>
  );
}

export function FieldEditor({
  t,
  section,
  original,
  close,
  commit,
  remove,
}: EditorProps) {
  const [f, setF] = useState<Field>(() => {
    if (!original) return { ...makeField("text", "Field"), label: "" };
    const field = structuredClone(original);
    // Earlier templates combined a heading and bold text in one style.
    if (field.style === "title")
      return { ...field, style: "bold", title: true };
    return field;
  });
  const [choices, setChoices] = useState(t.choices);
  const [error, setError] = useState("");
  const [dest, setDest] = useState(section.id);
  const patch = (p: Partial<Field>) => {
    setError("");
    setF((prev) => ({ ...prev, ...p }));
  };
  const current = { ...t, choices };
  function switchKind(kind: Kind) {
    const next = makeField(kind, "Field", {
      id: f.id,
      private: f.private,
      help: f.help,
      required: f.required && kind !== "instruction" && kind !== "formula",
      collapsed: f.collapsed,
    });
    if (usesSet(kind)) {
      const set = blankSet();
      setChoices([...choices, set]);
      next.setId = set.id;
    }
    if (kind === "formula") next.terms = [startTerm()];
    setF({ ...next, label: f.label });
    setError("");
  }
  function save() {
    const next = structuredClone(current);
    const field = f.private
      ? {
          ...f,
          initial: "",
          example: "",
          showEmpty: undefined,
          emptyText: undefined,
          beforeText: undefined,
          afterText: undefined,
          columns: f.columns.map((c) => ({ ...c, initial: "", example: "" })),
        }
      : f;
    const src = next.sections.find((s) => s.id === section.id)!;
    const index = src.fields.findIndex((field) => field.id === f.id);
    if (index !== -1) src.fields.splice(index, 1);
    const target = next.sections.find((s) => s.id === dest)!;
    target.fields.splice(
      index !== -1 && src === target ? index : target.fields.length,
      0,
      field,
    );
    if (
      next.layout &&
      (!original ||
        (f.style === "hidden") !== (original.style === "hidden") ||
        f.private !== original.private)
    ) {
      if (f.private || f.style === "hidden")
        next.layout = next.layout.filter((b) => b.source !== f.id);
      else if (!next.layout.some((b) => b.source === f.id))
        next.layout.push({
          id: f.id,
          kind: "field",
          source: f.id,
          text: "",
          tight: f.tight,
          emphasis: "none",
        });
    }
    const used = new Set(
      fieldsOf(next).flatMap((x) => [
        x.setId,
        ...x.columns.map((c) => c.setId),
      ]),
    );
    next.choices = next.choices.filter(
      (s) => used.has(s.id) || t.choices.some((a) => a.id === s.id),
    );
    for (const s of next.choices)
      if (!s.name.trim())
        s.name =
          (f.columns.find((c) => c.setId === s.id)?.label || f.label) +
          " choices";
    const parsed = templateSchema.safeParse(next);
    if (!parsed.success) {
      setError("Check field and choice names. Every name must be filled in.");
      return;
    }
    const problem = validateTemplate(parsed.data)[0];
    if (problem) {
      setError(problem);
      return;
    }
    commit(parsed.data);
  }

  return (
    <Modal title={original ? "Edit field" : "Add field"} onClose={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <TextBox
          label="Field label"
          value={f.label}
          required
          onChange={(label) => patch({ label })}
        />
        <Select
          label="Field type"
          value={f.kind}
          items={kindLabels}
          onChange={switchKind}
        />
        <small className="field-guidance">
          {f.kind === "date"
            ? "Date · for example, 2026-12-26. Blank uses today’s date."
            : f.kind === "choice"
              ? "Dropdown · for example, Exploration. The first choice is used when no default is set."
              : f.kind === "players"
                ? "Players · enter a name and Discord user ID for each player. Empty rows are omitted."
                : f.kind === "links"
                  ? "Linked list · for example, a treasure statement with item names and links. Empty entries are omitted."
                  : f.kind === "calculated"
                    ? "Calculated list · for example, encounter XP plus bonuses. Empty rows are omitted from the total."
                    : "Choose the value this field collects. Use sample values to check its output. Blank optional entries are omitted unless Always show is enabled."}
        </small>
        {original && original.kind !== f.kind && (
          <small>
            Changing type resets the field settings. Earlier drafts keep the
            original version.
          </small>
        )}
        {t.sections.length > 1 && (
          <Select label="Section" value={dest} onChange={setDest}>
            {t.sections.map((s) => (
              <option value={s.id} key={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        )}
        <div className="checks">
          {!["instruction", "formula"].includes(f.kind) && (
            <Check
              label="Required"
              checked={f.required}
              onChange={(required) =>
                patch({ required, collapsed: required ? false : f.collapsed })
              }
            />
          )}
          <Check
            label="Private"
            checked={f.private}
            onChange={(v) => patch({ private: v })}
          />
          {!f.required && (
            <Check
              label="Start collapsed"
              checked={f.collapsed}
              onChange={(collapsed) => patch({ collapsed })}
            />
          )}
        </div>
        {f.private && (
          <small>
            Hidden from messages. Defaults and examples will be cleared.
          </small>
        )}
        {f.kind === "text" && (
          <Check
            label="Offer to reuse for a new session"
            checked={f.carry}
            onChange={(carry) => patch({ carry })}
          />
        )}
        {f.kind === "toggle" && (
          <TextBox
            label="Reminder text"
            value={f.printLabel}
            hint={f.label}
            onChange={(printLabel) => patch({ printLabel })}
          />
        )}
        {usesSet(f.kind) && (
          <ChoiceEditor
            name={f.label}
            setId={f.setId}
            sets={choices}
            change={(setId, sets) => {
              setChoices(sets);
              patch(
                setId === f.setId ? {} : { setId, initial: "", example: "" },
              );
            }}
          />
        )}
        {isList(f.kind) && (
          <ListOptions f={f} t={current} patch={patch} sets={setChoices} />
        )}
        {f.kind === "formula" && (
          <FormulaEditor f={f} t={current} patch={patch} />
        )}
        <TextBox
          lines={f.kind === "instruction"}
          limit={2000}
          label={f.kind === "instruction" ? "Instructions" : "Help text"}
          value={f.help}
          onChange={(help) => patch({ help })}
        />
        {!isList(f.kind) && !["instruction", "formula"].includes(f.kind) && (
          <>
            {!["multi", "toggle"].includes(f.kind) && (
              <TextBox
                label="Placeholder"
                value={f.placeholder}
                onChange={(placeholder) => patch({ placeholder })}
              />
            )}
            <Defaults
              f={f}
              t={current}
              patch={patch}
              privateField={f.private}
            />
          </>
        )}
        <RuleEditor t={current} f={f} patch={patch} />
        {!f.private && outputOptions(f, patch)}
        <Footer error={error} cancel={close}>
          {original && (
            <button
              type="button"
              className="bad"
              onClick={() => setError(remove([original.id]))}
            >
              Remove field
            </button>
          )}
        </Footer>
      </form>
    </Modal>
  );
}
