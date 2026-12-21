import { Decimal } from "decimal.js";
import {
  answer,
  fieldsOf,
  initialAnswer,
  isList,
  type Template,
  type Field,
  type Row,
  type Answers,
  type Answer,
  type Column,
  type Operand,
} from "./model.ts";
import { validateTemplate, references } from "./references.ts";
import { validUrl, validId, isDecimal, validDate } from "./values.ts";
export { validId, validUrl };
export { validateTemplate };
const D = Decimal.clone({ precision: 48 });
export function decimal(value: string) {
  return new D(isDecimal(value) ? value.trim() : "0");
}
export function subtotal(row: Row) {
  return row.extras.reduce(
    (n, x) => (x.negative ? n.minus(decimal(x.value)) : n.plus(decimal(x.value))),
    decimal(row.value),
  );
}
export function sumRows(rows: Row[]) {
  return rows.reduce((n, r) => n.plus(subtotal(r)), new D(0));
}
export type Issue = { field: string; control: string; message: string };
export const controlId = (...parts: string[]) => "v:" + parts.join(":");
export function usedRow(f: Field, r: Row) {
  const qty =
    (f.kind === "awards" || (f.kind === "links" && f.quantity)) &&
    r.qty !== "1" &&
    r.qty.trim() !== "";
  if (f.kind === "group")
    return f.columns.some((c) => r.cells[c.id]?.trim()) || r.extras.some((e) => e.name.trim());
  return !!(
    qty ||
    r.name.trim() ||
    r.value.trim() ||
    r.choice ||
    r.extras.some((e) => e.name.trim() || e.value.trim())
  );
}
export function activeRows(f: Field, rows: Row[]) {
  return rows
    .map((r) => {
      const extras = r.extras.filter((x) => {
        if (f.kind === "group") return f.nested && x.name.trim();
        return (
          f.kind === "calculated" &&
          (x.negative ? f.negative : f.positive) &&
          (x.name.trim() || x.value.trim())
        );
      });
      return { ...r, extras };
    })
    .filter((r) => usedRow(f, r));
}
export function filled(f: Field, a: Answer) {
  return !!(a.text.trim() || a.selected.length || activeRows(f, a.rows).length);
}
export function matches(f: Field, source: Field, a: Answer) {
  const rule = f.rule;
  if (!rule) return true;
  if (rule.op === "filled") return filled(source, a);
  if (rule.op === "empty") return !filled(source, a);
  const equals =
    a.text.trim() === rule.target.trim() ||
    a.selected.includes(rule.target) ||
    a.rows.some((r) => r.choice === rule.target);
  return rule.op === "equals" ? equals : !equals;
}

function operand(term: Operand, source: Field | undefined, a: Answer): Decimal {
  if (term.metric === "literal") return decimal(term.constant);
  if (term.metric === "count")
    return new D(source?.kind === "multi" ? a.selected.length : a.rows.length);
  if (term.metric === "value")
    return source?.kind === "calculated" ? sumRows(a.rows) : decimal(a.text);
  return a.rows.reduce((total, r) => {
    if (source?.kind !== "group") return total.plus(decimal(r.qty));
    const left = decimal(r.cells[term.column] || "");
    const right = decimal(r.cells[term.other] || "");
    switch (term.metric) {
      case "difference":
        return total.plus(left.minus(right));
      case "product":
        return total.plus(left.times(right));
      case "ratio":
        if (right.isZero())
          throw Error(
            (source.columns.find((c) => c.id === term.other)?.label || source.label) +
              " cannot be zero.",
          );
        return total.plus(left.div(right));
      default:
        return total.plus(left);
    }
  }, new D(0));
}

function calculate(f: Field, all: Map<string, Field>, active: Answers) {
  let total = new D(0);
  for (const [i, term] of f.terms.entries()) {
    const source = all.get(term.source);
    if (term.metric !== "literal" && !active[term.source]) continue;
    const n = operand(term, source, active[term.source] || answer());
    if (i === 0) total = n;
    else if (term.op === "add") total = total.plus(n);
    else if (term.op === "subtract") total = total.minus(n);
    else if (term.op === "multiply") total = total.times(n);
    else {
      if (n.isZero()) throw Error((source?.label || "Divisor") + " cannot be zero.");
      total = total.div(n);
    }
  }
  const rounded = total.toDecimalPlaces(
    f.precision,
    { nearest: D.ROUND_HALF_UP, down: D.ROUND_FLOOR, up: D.ROUND_CEIL }[f.rounding],
  );
  if (!isDecimal(rounded.toFixed())) throw Error("Result is too large. Reduce the input amounts.");
  return rounded.toFixed();
}

function validateInput(t: Template, f: Field, a: Answer): Issue[] {
  const issues: Issue[] = [];
  function report(message: string, ...parts: string[]) {
    issues.push({ field: f.id, control: controlId(f.id, ...parts), message });
  }
  function scalar(c: Column | Field, v: string, ...path: string[]) {
    if (!v.trim()) {
      if (c.required) report("Enter " + c.label + ".", ...path);
      return;
    }
    if (c.kind === "mention" && !validId(v))
      report("Use Copy User ID in Discord and paste the digits.", ...path);
    if (c.kind === "link" && !validUrl(v))
      report("Enter an HTTP or HTTPS link for " + c.label + ".", ...path);
    if (c.kind === "number" && !isDecimal(v))
      report("Enter a number for " + c.label + ".", ...path);
    if (c.kind === "date" && !validDate(v)) report("Enter a date for " + c.label + ".", ...path);
    if (
      c.kind === "choice" &&
      !t.choices.find((s) => s.id === c.setId)?.options.some((o) => o.id === v)
    )
      report("Select a valid " + c.label + ".", ...path);
  }
  if (f.kind === "instruction" || f.kind === "formula") return issues;
  if (!isList(f.kind)) {
    if (f.kind === "multi") {
      if (!a.selected.length && f.required)
        report("Select at least one option for " + f.label + ".");
      const options = t.choices.find((s) => s.id === f.setId)?.options;
      if (a.selected.some((id) => !options?.some((o) => o.id === id)))
        report("Check choices for " + f.label + ".");
    } else scalar(f, a.text);
    return issues;
  }
  if (f.required && !filled(f, a))
    report("Add an entry for " + f.label + ".", f.single ? "" : "add");
  for (const r of a.rows) {
    const missingName = () => {
      if (!r.name.trim()) report("Enter " + f.nameLabel + ".", r.id, "name");
    };
    if (f.kind === "players") {
      missingName();
      if (!validId(r.value))
        report("Use Copy User ID in Discord and paste the digits.", r.id, "value");
    }
    if (f.kind === "links") {
      missingName();
      if ((f.linkRequired || r.value.trim()) && !validUrl(r.value))
        report("Enter an HTTP or HTTPS link for " + f.valueLabel + ".", r.id, "value");
    }
    if (f.kind === "awards") {
      const opt = t.choices.find((s) => s.id === f.setId)?.options.find((o) => o.id === r.choice);
      if (!opt) report("Choose an option for " + f.label + ".", r.id, "choice");
      else if (opt.prompt && !r.name.trim()) report("Enter " + opt.prompt + ".", r.id, "name");
    }
    if (
      (f.kind === "awards" || (f.kind === "links" && f.quantity)) &&
      (!/^[1-9]\d*$/.test(r.qty) || !Number.isSafeInteger(Number(r.qty)))
    )
      report("Enter a positive whole quantity.", r.id, "qty");
    if (f.kind === "group") {
      for (const c of f.columns) scalar(c, r.cells[c.id] || "", r.id, c.id);
    }
    if (f.kind === "calculated") {
      missingName();
      const valid = (s: string) =>
        isDecimal(s) && decimal(s).gte(0) && (f.decimals || decimal(s).isInteger());
      const error =
        "Enter a nonnegative " +
        (f.decimals ? "number" : "whole number") +
        " for " +
        f.valueLabel +
        ".";
      if (!valid(r.value)) report(error, r.id, "value");
      for (const x of r.extras) {
        if (!x.name.trim()) report("Enter a description for this adjustment.", r.id, x.id, "name");
        if (!valid(x.value)) report(error, r.id, x.id, "value");
      }
    }
  }
  return issues;
}

export function evaluate(t: Template, answers: Answers) {
  const problems = validateTemplate(t);
  const active: Answers = {};
  const issues: Issue[] = [];
  const fields = fieldsOf(t);
  const all = new Map(fields.map((f) => [f.id, f]));
  const visited = new Set<string>();
  const mathErrors = new Map<string, string>();
  function resolve(f: Field) {
    if (visited.has(f.id)) return;
    visited.add(f.id);
    for (const id of references(f)) resolve(all.get(id)!);
    if (f.rule) {
      const id = f.rule.source;
      if (!active[id] || !matches(f, all.get(id)!, active[id])) return;
    }
    const a = answers[f.id] ?? initialAnswer(f, t);
    if (f.kind === "formula") {
      try {
        active[f.id] = answer(calculate(f, all, active));
      } catch (error) {
        mathErrors.set(f.id, (error as Error).message);
        active[f.id] = answer();
      }
    } else if (isList(f.kind)) {
      active[f.id] = answer(f.intro ? a.text : "", activeRows(f, a.rows));
    } else active[f.id] = a;
  }
  if (!problems.length) {
    fields.forEach(resolve);
    for (const f of fields) {
      if (!active[f.id]) continue;
      if (mathErrors.has(f.id))
        issues.push({ field: f.id, control: controlId(f.id), message: mathErrors.get(f.id)! });
      issues.push(...validateInput(t, f, active[f.id]));
    }
  }
  return { active, issues, problems };
}
export type Evaluation = ReturnType<typeof evaluate>;
