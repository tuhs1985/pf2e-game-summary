import {
  makeChoice,
  makeSet,
  operandSchema,
  type Field,
  type Template,
  type ChoiceSet,
  type Choice,
  type Operand,
  fieldsOf,
  usesSet,
} from "../core/model.ts";
import { allowedMetrics } from "../core/references.ts";
import { GroupedOptions, optionsFor, Remove } from "./Controls.tsx";
import { TextBox, Select, Order, reordered } from "./EditorControls.tsx";

export function blankSet() {
  const set = makeSet("Choices", [makeChoice("First choice")]);
  set.name = "";
  set.options[0].label = "";
  return set;
}

export function ChoiceEditor({
  setId,
  sets,
  name,
  change,
}: {
  setId: string;
  sets: ChoiceSet[];
  name: string;
  change: (id: string, sets: ChoiceSet[]) => void;
}) {
  const current = sets.find((s) => s.id === setId);
  function update(patch: Partial<ChoiceSet>) {
    change(
      setId,
      sets.map((s) => (s === current ? { ...s, ...patch } : s)),
    );
  }
  const options = current?.options || [];
  function edit(o: Choice, patch: Partial<Choice>) {
    update({ options: options.map((x) => (x === o ? { ...o, ...patch } : x)) });
  }
  return (
    <fieldset className="stack">
      <legend>Dropdown choices</legend>
      <Select
        label="Choice set"
        value={setId}
        onChange={(id) => {
          if (id === "new") {
            const next = blankSet();
            change(next.id, [...sets, next]);
          } else change(id, sets);
        }}
      >
        {!current && <option value="">Select…</option>}
        {sets.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name || name + " choices"}
          </option>
        ))}
        <option value="new">+ New choice set</option>
      </Select>
      {current && (
        <>
          <TextBox
            label="Set name"
            value={current.name}
            hint={name + " choices"}
            onChange={(v) => update({ name: v })}
          />
          <small>Edits apply to every field using this set.</small>
          <div className="choice-items">
            {options.map((o, i) => (
              <div className="choice-item" key={o.id}>
                <div className="row">
                  <input
                    className="grow"
                    aria-label={"Choice " + (i + 1)}
                    placeholder="Choice name"
                    required
                    maxLength={180}
                    value={o.label}
                    onChange={(e) => edit(o, { label: e.target.value })}
                  />
                  <Order
                    name={"choice " + (i + 1)}
                    index={i}
                    length={options.length}
                    move={(dest) => update({ options: reordered(options, i, dest) })}
                  />
                  <Remove
                    label={"choice " + (i + 1)}
                    onClick={() => update({ options: options.filter((x) => x !== o) })}
                  />
                </div>
                <details>
                  <summary>Choice settings</summary>
                  <TextBox
                    label={"Group " + (i + 1)}
                    value={o.group}
                    onChange={(group) => edit(o, { group })}
                  />
                  <TextBox
                    label={"Printed name " + (i + 1)}
                    hint={o.label}
                    value={o.print}
                    onChange={(print) => edit(o, { print })}
                  />
                  <TextBox
                    label={"Emoji " + (i + 1)}
                    value={o.icon}
                    onChange={(icon) => edit(o, { icon })}
                  />
                  <TextBox
                    label={"Custom name prompt " + (i + 1)}
                    hint="Choice + quantity only"
                    value={o.prompt}
                    onChange={(prompt) => edit(o, { prompt })}
                  />
                </details>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="wide"
            onClick={(e) => {
              const box = e.currentTarget.previousElementSibling!;
              update({ options: [...options, { ...makeChoice("New"), label: "" }] });
              requestAnimationFrame(() =>
                box.querySelector<HTMLInputElement>(".choice-item:last-child input")?.focus(),
              );
            }}
          >
            + Add choice
          </button>
        </>
      )}
    </fieldset>
  );
}
type Settings = { f: Field; t: Template; patch: (change: Partial<Field>) => void };
const metricNames: Record<Operand["metric"], string> = {
  value: "Value or total",
  count: "Count entries",
  sum: "Sum",
  literal: "Constant",
  product: "Sum of row products",
  difference: "Sum of row differences",
  ratio: "Sum of row divisions",
};
export function startTerm(f?: Field, op: Operand["op"] = "add") {
  const metric = f ? allowedMetrics(f)[0] : "literal";
  return operandSchema.parse({
    op,
    source: f?.id || "",
    metric,
    constant: metric === "literal" ? "0" : "",
  });
}
export function FormulaEditor({ f, t, patch }: Settings) {
  const eligible = fieldsOf(t).filter(
    (x) => x.id !== f.id && (f.private || !x.private) && allowedMetrics(x).length,
  );
  function change(i: number, term: Partial<Operand>) {
    patch({ terms: f.terms.map((x, j) => (i === j ? { ...x, ...term } : x)) });
  }
  return (
    <fieldset className="stack">
      <legend>Calculation</legend>
      <small>Steps run from top to bottom. Rounding applies to the final result.</small>
      {f.terms.map((term, i) => {
        const n = i + 1,
          src = eligible.find((x) => x.id === term.source);
        const columns = src?.columns.filter((c) => c.kind === "number");
        return (
          <div key={i} className="step">
            <div className="bar">
              <strong>{i === 0 ? "Start with" : "Step " + n}</strong>
              {i > 0 && (
                <Remove
                  label={"step " + n}
                  onClick={() => patch({ terms: f.terms.filter((_, j) => i !== j) })}
                />
              )}
            </div>
            {i > 0 && (
              <Select
                label={"Operation " + n}
                value={term.op}
                items={{
                  add: "Add",
                  subtract: "Subtract",
                  multiply: "Multiply by",
                  divide: "Divide by",
                }}
                onChange={(op) => change(i, { op })}
              />
            )}
            <Select
              label={"Source " + n}
              value={term.source}
              onChange={(v) =>
                change(
                  i,
                  startTerm(
                    eligible.find((x) => x.id === v),
                    term.op,
                  ),
                )
              }
            >
              <option value="">Constant</option>
              {eligible.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </Select>
            {src ? (
              <Select
                label={"Use " + n}
                value={term.metric}
                onChange={(metric) => change(i, { metric, column: "", other: "" })}
              >
                {allowedMetrics(src).map((m) => (
                  <option key={m} value={m}>
                    {metricNames[m]}
                  </option>
                ))}
              </Select>
            ) : (
              <TextBox
                label={"Constant " + n}
                value={term.constant}
                required
                onChange={(constant) => change(i, { constant })}
              />
            )}
            {src?.kind === "group" &&
              term.metric !== "count" &&
              (["column", "other"] as const).map((k, j) =>
                j && term.metric === "sum" ? null : (
                  <Select
                    key={k}
                    label={(j ? "Second column " : "Column ") + n}
                    value={term[k]}
                    onChange={(v) => change(i, { [k]: v })}
                  >
                    <option value="">Choose column…</option>
                    {columns?.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                ),
              )}
          </div>
        );
      })}
      <button type="button" onClick={() => patch({ terms: [...f.terms, startTerm()] })}>
        + Add step
      </button>
      <div className="row">
        <Select
          label="Rounding"
          value={f.rounding}
          items={{ nearest: "Nearest", up: "Up", down: "Down" }}
          onChange={(rounding) => patch({ rounding })}
        />
        <Select
          label="Decimal places"
          value={String(f.precision)}
          onChange={(value) => patch({ precision: Number(value) })}
        >
          {Array.from({ length: 11 }, (_, i) => (
            <option key={i}>{i}</option>
          ))}
        </Select>
      </div>
      <TextBox label="Unit" value={f.unit} onChange={(unit) => patch({ unit })} />
    </fieldset>
  );
}

export function RuleEditor({ f, t, patch }: Settings) {
  const choices = fieldsOf(t).filter(
    (x) => x.id !== f.id && x.kind !== "instruction" && (f.private || !x.private),
  );
  const r = f.rule;
  const src = choices.find((x) => x.id === r?.source);
  return (
    <details open={!!r || undefined}>
      <summary>Visibility rule</summary>
      <Select
        label="Show when"
        value={r?.source || ""}
        onChange={(source) =>
          patch({ rule: source ? { source, op: "filled", target: "" } : undefined })
        }
      >
        <option value="">Always visible</option>
        {choices.map((x) => (
          <option key={x.id} value={x.id}>
            {x.label}
          </option>
        ))}
      </Select>
      {r && src && (
        <>
          <Select
            label="Condition"
            value={r.op}
            onChange={(op) => patch({ rule: { ...r, op, target: "" } })}
          >
            <option value="filled">Has a value</option>
            <option value="empty">Is empty</option>
            {!["links", "players", "calculated", "group", "toggle"].includes(src.kind) && (
              <>
                <option value="equals">Equals</option>
                <option value="different">Does not equal</option>
              </>
            )}
          </Select>
          {["equals", "different"].includes(r.op) &&
            (usesSet(src.kind) ? (
              <Select
                label="Comparison"
                value={r.target}
                onChange={(target) => patch({ rule: { ...r, target } })}
              >
                <option value="">Select…</option>
                <GroupedOptions options={optionsFor(t, src.setId)} />
              </Select>
            ) : (
              <TextBox
                label="Comparison"
                required
                value={r.target}
                onChange={(target) => patch({ rule: { ...r, target } })}
              />
            ))}
        </>
      )}
    </details>
  );
}
