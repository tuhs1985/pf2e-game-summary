import { useState, useRef, type ReactNode } from "react";
import { WorkspacePanes } from "./WorkspacePanes.tsx";
import {
  type Template,
  type Answers,
  type Field,
  type Answer,
  type Draft,
  initialAnswer,
  isList,
  limits,
} from "../core/model.ts";
import { evaluate, controlId, filled, type Evaluation, type Issue } from "../core/evaluate.ts";
import { message, withUnit } from "../core/message.ts";
import {
  Control,
  FieldLabel,
  focusControl,
  optionsFor,
  InvalidControl,
  useValidation,
} from "./Controls.tsx";
import { ListControl } from "./ListControl.tsx";
import { DiscordCount } from "./DiscordCount.tsx";

function Input({
  t,
  f,
  a,
  change,
  computed,
}: {
  t: Template;
  f: Field;
  a: Answer;
  change: (a: Answer) => void;
  computed: Answer;
}) {
  const options = optionsFor(t, f.setId);
  const id = controlId(f.id);
  const validation = useValidation(id);
  if (isList(f.kind)) return <ListControl t={t} f={f} a={a} onChange={change} />;
  switch (f.kind) {
    case "instruction":
      return <p className="instructions">{f.help || f.label}</p>;
    case "formula":
      return (
        <output {...validation} tabIndex={-1} id={id}>
          {computed.text ? withUnit(f, computed.text) : "—"}
        </output>
      );
    case "toggle":
      return (
        <label className="check">
          <Control
            id={id}
            kind="toggle"
            required={f.required}
            label={f.printLabel || f.label}
            value={a.text}
            onChange={(text) => change({ ...a, text })}
          />
          {f.printLabel || f.label}
        </label>
      );
    case "multi":
      return (
        <div
          className="checks"
          role="group"
          aria-label={f.label}
          {...validation}
          tabIndex={-1}
          id={id}
        >
          {options.map((o) => (
            <label key={o.id}>
              <input
                type="checkbox"
                checked={a.selected.includes(o.id)}
                onChange={(e) =>
                  change({
                    ...a,
                    selected: e.target.checked
                      ? [...a.selected, o.id]
                      : a.selected.filter((v) => v !== o.id),
                  })
                }
              />
              {o.label}
            </label>
          ))}
        </div>
      );
    default:
      return (
        <Control
          id={id}
          kind={f.kind}
          label={f.label}
          value={a.text}
          required={f.required}
          maxLength={limits.longText}
          placeholder={f.placeholder}
          options={options}
          onChange={(text) => change({ ...a, text })}
        />
      );
  }
}

function Fold({
  title,
  count,
  children,
}: {
  title: ReactNode;
  count: number;
  children: ReactNode;
}) {
  return (
    <details className="fold">
      <summary>
        {title} <small>{count ? "(" + count + ")" : "(optional)"}</small>
      </summary>
      <div>{children}</div>
    </details>
  );
}
export function SessionFields({
  t,
  values,
  change,
  report = false,
  evaluation = evaluate(t, values),
}: {
  t: Template;
  values: Answers;
  change: (values: Answers) => void;
  report?: boolean;
  evaluation?: Evaluation;
}) {
  const { active, issues, problems } = evaluation;
  if (problems.length) return <p role="alert">{problems[0]}</p>;
  return (
    <>
      {t.sections.map((section) => {
        const fields = section.fields.filter((f) => active[f.id]);
        if (!fields.length) return null;
        const collapse = section.collapsed && !fields.some((f) => f.required);
        const content = (
          <>
            {section.help && <small>{section.help}</small>}
            {fields.map((f) => {
              const a = values[f.id] || initialAnswer(f, t);
              const current = active[f.id];
              const count =
                current.rows.length || current.selected.length || Number(filled(f, current));
              const error =
                (report || f.kind === "formula") && issues.find((i) => i.field === f.id);
              const heading = (
                <FieldLabel text={f.label} required={f.required} privateField={f.private} />
              );
              const control = (
                <>
                  {f.help && f.kind !== "instruction" && <small className="help">{f.help}</small>}
                  <InvalidControl.Provider value={error ? error.control : undefined}>
                    <Input
                      t={t}
                      f={f}
                      a={a}
                      computed={current}
                      change={(value) => change({ ...values, [f.id]: value })}
                    />
                  </InvalidControl.Provider>
                  {error && (
                    <p id={error.control + ":error"} className="bad" role="alert">
                      {error.message}
                    </p>
                  )}
                </>
              );
              return (
                <div
                  className={"field " + (isList(f.kind) ? "collection" : "")}
                  key={f.id}
                  data-field={f.id}
                >
                  {f.collapsed && !f.required ? (
                    <Fold title={heading} count={count}>
                      {control}
                    </Fold>
                  ) : (
                    <>
                      {isList(f.kind) ? (
                        <h3>{heading}</h3>
                      ) : (
                        f.kind !== "instruction" &&
                        (f.kind !== "toggle" || f.private || f.required || f.printLabel) && (
                          <label htmlFor={controlId(f.id)}>{heading}</label>
                        )
                      )}
                      {control}
                    </>
                  )}
                </div>
              );
            })}
          </>
        );
        return collapse ? (
          <Fold
            key={section.id}
            title={section.name}
            count={fields.filter((f) => filled(f, active[f.id])).length}
          >
            {content}
          </Fold>
        ) : (
          <fieldset key={section.id}>
            <legend>{section.name}</legend>
            {content}
          </fieldset>
        );
      })}
    </>
  );
}

function showError(first: Issue) {
  let target = document.getElementById(first.control);
  if (!target) {
    const field = document.querySelector<HTMLElement>('[data-field="' + first.field + '"]');
    target = field?.querySelector("input,button,textarea,select") ?? null;
  }
  if (target) requestAnimationFrame(() => focusControl(target.id));
}
export function Session({
  saveStatus,
  draft,
  update,
  actions,
}: {
  draft: Draft;
  update: (draft: Draft) => void;
  actions: ReactNode;
  saveStatus: string;
}) {
  const [report, setReport] = useState(false);
  const [output, setOutput] = useState("");
  const [notice, setNotice] = useState("");
  const [stale, setStale] = useState(false);
  const token = useRef(0);
  const pane = useRef<HTMLElement>(null);
  const t = draft.template;
  const evaluation = evaluate(t, draft.answers);
  const discordText =
    draft.format === "discord" && !evaluation.problems.length
      ? message(t, draft.answers, "discord", evaluation)
      : undefined;
  function edit(next: Partial<Draft>) {
    token.current++;
    if (output) setStale(true);
    setOutput("");
    setNotice("");
    update({ ...draft, ...next, updated: Date.now() });
  }
  async function copy(text: string) {
    const key = ++token.current;
    try {
      await navigator.clipboard.writeText(text);
      if (key === token.current) setNotice("Summary copied.");
    } catch {
      if (key === token.current)
        setNotice("Clipboard unavailable. Select the text to copy manually.");
    }
  }
  function generate() {
    setReport(true);
    if (evaluation.issues.length) {
      showError(evaluation.issues[0]);
      return;
    }
    if (evaluation.problems.length) return;
    const text = discordText ?? message(t, draft.answers, draft.format, evaluation);
    setStale(false);
    setOutput(text);
    if (text) void copy(text);
    else setNotice("Enter a public value or check the message layout.");
    requestAnimationFrame(() => pane.current?.scrollIntoView({ block: "nearest" }));
  }
  return (
    <WorkspacePanes saveStatus={saveStatus}>
      <form
        className="card"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          generate();
        }}
      >
        <div className="bar">
          <h2>Session</h2>
          {actions}
        </div>
        <SessionFields
          t={t}
          values={draft.answers}
          change={(answers) => edit({ answers })}
          report={report}
          evaluation={evaluation}
        />
        <label className="format">
          Output
          <select
            aria-label="Output"
            value={draft.format}
            onChange={(e) => edit({ format: e.target.value as Draft["format"] })}
          >
            <option value="discord">Discord Markdown</option>
            <option value="plain">Plain text</option>
          </select>
        </label>
        {discordText !== undefined && !output && <DiscordCount text={discordText} />}
        <button type="submit" className="primary">
          Generate Summary
        </button>
        {stale && (
          <small role="status">Session changed. Generate again to update the summary.</small>
        )}
      </form>
      <article ref={pane} className={"card side " + (!output && !notice ? "empty" : "")}>
        <div className="bar">
          <h2>{draft.format === "discord" ? "Discord summary" : "Plain text summary"}</h2>
          {output && (
            <button type="button" onClick={() => void copy(output)}>
              Copy summary
            </button>
          )}
        </div>
        {output && draft.format === "discord" && <DiscordCount text={output} />}
        {notice && <p role="status">{notice}</p>}
        {output ? (
          <pre aria-label="Generated summary" tabIndex={0}>
            {output}
          </pre>
        ) : (
          !notice && <p>Use Generate Summary to see and copy your post.</p>
        )}
      </article>
    </WorkspacePanes>
  );
}
