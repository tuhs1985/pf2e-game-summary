import { removeSources } from "../core/lines.ts";
import { useState, useRef, useEffect, type ReactNode } from "react";
import { WorkspacePanes } from "./WorkspacePanes.tsx";
import {
  duplicateSection,
  duplicateField,
  fieldsOf,
  makeSection,
  moveField,
  nextRevision,
  sampleAnswers,
  uid,
  type Template,
  type Answer,
  type Section,
  type Field,
  type Answers,
} from "../core/model.ts";
import { references, validateTemplate } from "../core/references.ts";
import { starters } from "../core/starters.ts";
import { message } from "../core/message.ts";
import { SessionFields } from "./Session.tsx";
import { FieldEditor } from "./FieldEditor.tsx";
import { Modal, DialogButton } from "./Controls.tsx";
import { Check, Footer, Order, TextBox, reordered } from "./EditorControls.tsx";
import { kindLabels, limits, templateSchema } from "../core/model.ts";
import { Layout } from "./Layout.tsx";
import { Preview } from "./Preview.tsx";
import { DiscordCount } from "./DiscordCount.tsx";
import { Grip, ReorderList, ReorderRow } from "./Reorder.tsx";

type Selection =
  | { kind: "section"; section?: Section }
  | { kind: "field"; section: Section; field?: Field };
function copyName(value: string, n = 1) {
  const suffix = n === 1 ? " copy" : " copy " + n;
  return value.slice(0, limits.name - suffix.length).trimEnd() + suffix;
}
type Props = {
  saveStatus: string;
  template: Template;
  isNew: boolean;
  onNew: (name: string) => void;
  onDelete?: () => void;
  save: (t: Template, use: boolean) => Promise<void>;
  nameUsed: (t: Template) => boolean;
  onDirty: (dirty: boolean) => void;
};

function SectionEditor({
  section,
  save,
  remove,
  close,
}: {
  section?: Section;
  save: (s: Section) => void;
  remove: (s: Section) => string;
  close: () => void;
}) {
  const [s, update] = useState(
    () => section ?? { ...makeSection("Section"), name: "" },
  );
  const [error, setError] = useState("");
  return (
    <Modal title={section ? "Edit section" : "Add section"} onClose={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!s.name.trim()) {
            setError("Enter a section name.");
            return;
          }
          save({ ...s, name: s.name.trim() });
        }}
      >
        <TextBox
          label="Section name"
          required
          value={s.name}
          onChange={(name) => update({ ...s, name })}
        />
        <TextBox
          label="Help text"
          value={s.help}
          onChange={(help) => update({ ...s, help })}
        />
        <Check
          label="Start collapsed when optional"
          checked={s.collapsed}
          onChange={(collapsed) => update({ ...s, collapsed })}
        />
        <Footer error={error} cancel={close}>
          {section && (
            <button
              type="button"
              className="bad"
              onClick={() => setError(remove(section))}
            >
              Remove section
            </button>
          )}
        </Footer>
      </form>
    </Modal>
  );
}

export function Designer({
  template,
  isNew,
  save,
  onNew,
  onDelete,
  nameUsed,
  onDirty,
  saveStatus,
}: Props) {
  const [t, set] = useState(template);
  const [history, setHistory] = useState<Template[]>([]);
  const [newName, nameDraft] = useState<string>();
  const [selection, select] = useState<Selection>();
  const [layoutMode, layout] = useState(false);
  const [formMode, form] = useState(false);
  const [format, setFormat] = useState<"preview" | "discord" | "plain">(
    "preview",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [testValues, test] = useState<
    Record<string, { kind: Field["kind"]; private: boolean; answer: Answer }>
  >({});
  const preview = useRef<HTMLElement>(null);
  useEffect(() => {
    set(template);
    setHistory([]);
  }, [template]);
  const duplicateName =
    !!newName?.trim() && nameUsed({ ...template, id: "", name: newName });
  const original = starters.some((s) => s.id === t.id);
  const changed = history.length > 0 || isNew || t.id !== template.id;
  const values = sampleAnswers(t);
  for (const f of fieldsOf(t)) {
    const entry = testValues[f.id];
    if (entry?.kind === f.kind && entry.private === f.private)
      values[f.id] = entry.answer;
  }
  function tryValues(v: Answers) {
    const next = { ...testValues };
    for (const f of fieldsOf(t))
      if (v[f.id] !== values[f.id])
        next[f.id] = { kind: f.kind, private: f.private, answer: v[f.id] };
    test(next);
  }
  function commit(next: Template) {
    setError("");
    setHistory((h) => [...h.slice(-49), t]);
    set(next);
    select(undefined);
    onDirty(true);
  }
  function undo() {
    const prev = history[history.length - 1];
    if (!prev) return;
    set(prev);
    setHistory(history.slice(0, -1));
    setError("");
    onDirty(history.length > 1 || isNew || prev.id !== template.id);
  }
  function freshCopy() {
    const base = t.name.trim() || "Template";
    const copy = {
      ...structuredClone(t),
      id: uid(),
      name: copyName(base),
      revision: 1,
    };
    for (let i = 2; nameUsed(copy); i++) copy.name = copyName(base, i);
    return copy;
  }
  async function finish(use: boolean) {
    if (!changed && !isNew) {
      if (use) {
        setSaving(true);
        try {
          await save(template, true);
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Could not save the template.",
          );
        } finally {
          setSaving(false);
        }
      }
      return;
    }
    let next = original
      ? freshCopy()
      : t.id === template.id && !isNew
        ? nextRevision(t)
        : structuredClone(t);
    next.name =
      original && t.name.trim() !== template.name
        ? t.name.trim()
        : next.name.trim();
    const issue = !next.name
      ? "Enter a template name."
      : nameUsed(next)
        ? "Choose a unique template name."
        : !fieldsOf(next).length
          ? "Add a field before saving."
          : validateTemplate(next)[0];
    if (issue) {
      setError(issue);
      return;
    }
    const validated = templateSchema.safeParse(next);
    if (!validated.success || fieldsOf(next).length > limits.fields) {
      setError(
        "Check template size. Use up to 60 sections, 150 fields per section, 500 fields overall and 600 message blocks.",
      );
      return;
    }
    setSaving(true);
    try {
      await save(validated.data, use);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save the template.",
      );
    } finally {
      setSaving(false);
    }
  }
  function remove(ids: string[], section?: Section) {
    const dependencies = fieldsOf(t).filter(
      (f) =>
        !ids.includes(f.id) && references(f).some((id) => ids.includes(id)),
    );
    if (dependencies.length)
      return (
        "Still used by " +
        dependencies.map((f) => f.label).join(", ") +
        ". Edit those rules or calculations first."
      );
    const uses = t.layout?.some((b) => ids.includes(b.source));
    if (
      !window.confirm(
        "Remove this " +
          (section ? "section and its fields" : "field") +
          (uses ? " and its message blocks" : "") +
          "?",
      )
    )
      return "";
    const next = structuredClone(t);
    next.sections = next.sections.filter((s) => section?.id !== s.id);
    for (const s of next.sections)
      s.fields = s.fields.filter((f) => !ids.includes(f.id));
    if (next.layout) next.layout = removeSources(next.layout, ids);
    commit(next);
    return "";
  }
  function duplicate(s: Section, index?: number) {
    const next = structuredClone(t);
    const position = t.sections.indexOf(s);
    if (index === undefined) {
      const dup = duplicateSection(s);
      dup.name = copyName(dup.name);
      next.sections.splice(position + 1, 0, dup);
    } else {
      const dup = duplicateField(s.fields[index]);
      dup.label = copyName(dup.label);
      next.sections[position].fields.splice(index + 1, 0, dup);
    }
    commit(next);
  }

  const close = () => select(undefined);
  const sample = formMode
    ? ""
    : message(t, values, format === "plain" ? "plain" : "discord");
  const sections: ReactNode = t.sections.map((s, i) => (
    <ReorderRow key={s.id} id={s.id} index={i}>
      <fieldset>
        <legend>{s.name}</legend>
        <div className="bar">
          <nav>
            <Grip name={"section " + s.name} />
            <DialogButton
              aria-label={"Edit section " + s.name}
              onClick={() => select({ kind: "section", section: s })}
            >
              Edit section
            </DialogButton>
            <button
              aria-label={"Duplicate section " + s.name}
              title="Duplicate section"
              onClick={() => duplicate(s)}
            >
              ⧉
            </button>
          </nav>
          <Order
            name={"section " + s.name}
            index={i}
            length={t.sections.length}
            move={(dest) =>
              commit({ ...t, sections: reordered(t.sections, i, dest) })
            }
          />
        </div>
        <ReorderList
          label={s.name + " fields"}
          ids={s.fields.map((f) => f.id)}
          move={(from, to) => {
            const next = structuredClone(t);
            next.sections[i].fields = reordered(
              next.sections[i].fields,
              from,
              to,
            );
            commit(next);
          }}
        >
          {s.fields.map((f, j) => {
            const edit = () => select({ kind: "field", section: s, field: f });
            return (
              <ReorderRow className="line" key={f.id} id={f.id} index={j}>
                <Grip name={f.label} />
                <DialogButton className="name grow" onClick={edit}>
                  {f.label}
                  <small>
                    {f.private ? "Private · " : ""}
                    {kindLabels[f.kind]}
                  </small>
                </DialogButton>
                <DialogButton onClick={edit} aria-label={"Edit " + f.label}>
                  Edit
                </DialogButton>
                <button
                  aria-label={"Duplicate " + f.label}
                  title="Duplicate field"
                  onClick={() => duplicate(s, j)}
                >
                  ⧉
                </button>
                <Order
                  name={f.label}
                  index={j}
                  length={s.fields.length}
                  move={(dest) => {
                    const next = structuredClone(t);
                    moveField(next, f.id, s.id, dest);
                    commit(next);
                  }}
                />
              </ReorderRow>
            );
          })}
        </ReorderList>
        <DialogButton
          className="wide"
          onClick={() => select({ kind: "field", section: s })}
        >
          + Add field
        </DialogButton>
      </fieldset>
    </ReorderRow>
  ));
  return (
    <>
      <WorkspacePanes saveStatus={saveStatus}>
        <article className="card">
          <div className="bar">
            <h2>Template designer</h2>
            <nav>
              <button onClick={undo} disabled={!history.length || saving}>
                Undo
              </button>
              <button
                className="jump"
                onClick={() => preview.current?.scrollIntoView()}
              >
                Preview ↓
              </button>
            </nav>
          </div>
          <TextBox
            label="Template name"
            value={t.name}
            onChange={(name) => commit({ ...t, name })}
          />
          <div className="bar">
            <small>
              {original
                ? "Starter · edits save as a copy"
                : changed
                  ? "Unsaved changes"
                  : "Revision " + t.revision}
            </small>
            <div className="row">
              <DialogButton onClick={() => nameDraft("")}>New</DialogButton>
              <button onClick={() => commit(freshCopy())}>
                Duplicate template
              </button>
              {onDelete && t.id === template.id && (
                <button className="bad" onClick={onDelete}>
                  Delete template
                </button>
              )}
            </div>
          </div>
          {!isNew && t.id !== template.id && (
            <small>Session uses {template.name}</small>
          )}
          <nav className="tabs">
            <button aria-pressed={!layoutMode} onClick={() => layout(false)}>
              Form
            </button>
            <button aria-pressed={layoutMode} onClick={() => layout(true)}>
              Message layout
            </button>
          </nav>
          {layoutMode ? (
            <Layout t={t} values={values} commit={commit} />
          ) : (
            <>
              <ReorderList
                label="Sections"
                ids={t.sections.map((s) => s.id)}
                move={(from, to) =>
                  commit({ ...t, sections: reordered(t.sections, from, to) })
                }
              >
                {sections}
              </ReorderList>
              <DialogButton
                className="wide"
                onClick={() => select({ kind: "section" })}
              >
                + Add section
              </DialogButton>
            </>
          )}
          <div className="design-actions">
            {error && (
              <p className="bad" role="alert">
                {error}
              </p>
            )}
            <div className="row">
              <button
                className="grow"
                disabled={!changed || saving}
                onClick={() => finish(false)}
              >
                Save template
              </button>
              <button
                className="grow"
                disabled={saving}
                onClick={() => finish(true)}
              >
                Save and use
              </button>
            </div>
          </div>
        </article>
        <article ref={preview} className="card side">
          <div className="bar">
            <h2>{formMode ? "Sample form" : "Sample message"}</h2>
            <button onClick={() => form(!formMode)}>
              {formMode ? "Message" : "Try form"}
            </button>
          </div>
          {formMode ? (
            <SessionFields t={t} values={values} change={tryValues} />
          ) : (
            <>
              <nav className="tabs sample-tabs">
                <button
                  aria-pressed={format === "preview"}
                  onClick={() => setFormat("preview")}
                >
                  Preview
                </button>
                <button
                  aria-pressed={format === "discord"}
                  onClick={() => setFormat("discord")}
                >
                  Markdown
                </button>
                <button
                  aria-pressed={format === "plain"}
                  onClick={() => setFormat("plain")}
                >
                  Plain text
                </button>
              </nav>
              {format !== "plain" && <DiscordCount text={sample} />}
              {!sample ? (
                <p>Choose Try form to enter sample values.</p>
              ) : format === "preview" ? (
                <Preview content={sample} />
              ) : (
                <pre>{sample}</pre>
              )}
            </>
          )}
          <small>
            Sample entries stay separate from sessions and shared templates.
          </small>
          <div className="bar">
            <button onClick={() => test({})}>Reset sample</button>
            <button className="jump" onClick={() => window.scrollTo(0, 0)}>
              ↑ Editor
            </button>
          </div>
        </article>
      </WorkspacePanes>
      {newName !== undefined && (
        <Modal title="New template" onClose={() => nameDraft(undefined)}>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              if (newName.trim() && !duplicateName) onNew(newName.trim());
            }}
          >
            <label>
              New template name
              <input
                autoFocus
                required
                maxLength={limits.name}
                value={newName}
                onChange={(e) => nameDraft(e.target.value)}
              />
            </label>
            <Footer
              cancel={() => nameDraft(undefined)}
              submit="Create"
              disabled={!newName.trim() || duplicateName}
              error={duplicateName ? "Choose a unique template name." : ""}
            />
          </form>
        </Modal>
      )}
      {selection?.kind === "field" && (
        <FieldEditor
          t={t}
          section={selection.section}
          original={selection.field}
          close={close}
          commit={commit}
          remove={remove}
        />
      )}
      {selection?.kind === "section" && (
        <SectionEditor
          section={selection.section}
          close={close}
          remove={(s) =>
            remove(
              s.fields.map((f) => f.id),
              s,
            )
          }
          save={(s) => {
            const sections = selection.section
              ? t.sections.map((x) => (x.id === s.id ? s : x))
              : [...t.sections, s];
            commit({ ...t, sections });
          }}
        />
      )}
    </>
  );
}
