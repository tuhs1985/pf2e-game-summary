import {
  fieldsOf,
  isList,
  usesSet,
  type Template,
  type Field,
  type Operand,
  type Block,
} from "./model.ts";
import { isDecimal, validSetting } from "./values.ts";

export const references = (f: Field) => [
  ...(f.rule ? [f.rule.source] : []),
  ...f.terms.filter((t) => t.metric !== "literal").map((t) => t.source),
];
export function allowedMetrics(f: Field): Operand["metric"][] {
  const metrics: Operand["metric"][] = [];
  if (["number", "formula", "calculated"].includes(f.kind)) metrics.push("value");
  if (isList(f.kind) || f.kind === "multi") metrics.push("count");
  if (f.kind === "awards" || (f.kind === "links" && f.quantity)) metrics.push("sum");
  if (f.kind === "group" && f.columns.some((c) => c.kind === "number"))
    metrics.push("sum", "product", "difference", "ratio");
  return metrics;
}

export function effectiveLayout(t: Template): Block[] {
  return (
    t.layout ??
    fieldsOf(t)
      .filter((f) => !f.private && f.style !== "hidden")
      .map((f) => ({
        id: f.id,
        source: f.id,
        kind: "field",
        tight: f.tight,
        text: "",
        emphasis: "none",
      }))
  );
}
export function validateTemplate(t: Template): string[] {
  const fields = fieldsOf(t);
  const errors = new Set<string>();
  const ids = new Set<string>();
  const byId = new Map(fields.map((f) => [f.id, f]));
  const sets = new Map(t.choices.map((c) => [c.id, c]));
  const identify = (items: { id: string }[]) => {
    for (const { id } of items) {
      if (ids.has(id)) errors.add("Two entries share the same identifier.");
      ids.add(id);
    }
  };
  identify(t.sections);
  identify(fields);
  identify(t.choices);
  for (const set of t.choices) {
    identify(set.options);
    if (!set.options.length) errors.add(set.name + " needs at least one choice.");
  }
  function checkChoice(f: {
    label: string;
    setId: string;
    initial: string;
    example: string;
    kind: string;
  }) {
    const set = sets.get(f.setId);
    if (!set) errors.add(f.label + " needs a choice set.");
    else
      for (const v of [f.initial, f.example]) {
        if (
          v &&
          (f.kind === "multi" ? v.split(",") : [v]).some(
            (id) => !set.options.some((c) => c.id === id),
          )
        )
          errors.add(f.label + " uses a missing default or example choice.");
      }
  }
  for (const f of fields) {
    identify(f.columns);
    for (const c of [f, ...f.columns]) {
      if (!validSetting(c.kind, c.example) || !validSetting(c.kind, c.initial))
        errors.add("Check the example and default value for " + c.label + ".");
    }
    if (isList(f.kind) && !f.single && !f.addLabel.trim())
      errors.add(f.label + " needs an add button label.");
    if (
      ["players", "links", "calculated"].includes(f.kind) &&
      (!f.nameLabel.trim() || !f.valueLabel.trim())
    )
      errors.add(f.label + " needs both column labels.");
    if (f.intro && !f.introLabel.trim()) errors.add(f.label + " needs a statement label.");
    if (f.single && f.kind !== "group") errors.add(f.label + " cannot be a single record.");
    if (f.nested && (f.kind !== "group" || !f.nestedLabel.trim()))
      errors.add(f.label + " needs a valid child label.");
    if (usesSet(f.kind)) checkChoice(f);
    if (f.kind === "group" && !f.columns.length)
      errors.add(f.label + " needs at least one column.");
    for (const c of f.columns) if (c.kind === "choice") checkChoice(c);
    if (f.kind === "formula" && !f.terms.length) errors.add(f.label + " needs a calculation.");
    if (f.kind !== "formula" && f.terms.length) errors.add(f.label + " cannot use a calculation.");
    if (f.kind !== "group" && f.columns.length) errors.add(f.label + " cannot use custom columns.");
    for (const id of references(f)) {
      const source = byId.get(id);
      if (!source) errors.add(f.label + " refers to a missing field.");
      else if (!f.private && source.private)
        errors.add(f.label + " depends on private field " + source.label + ".");
    }
    if (f.rule) {
      const src = byId.get(f.rule.source);
      if (src && ["equals", "different"].includes(f.rule.op)) {
        if (!f.rule.target.trim()) errors.add(f.label + " needs a comparison value.");
        if (usesSet(src.kind) && !sets.get(src.setId)?.options.some((o) => o.id === f.rule?.target))
          errors.add(f.label + " depends on a missing choice.");
      }
    }
    for (const term of f.terms) {
      if (term.metric === "literal") {
        if (term.source || term.column || term.other)
          errors.add(f.label + " cannot reference another field in a constant.");
        if (!isDecimal(term.constant)) errors.add(f.label + " needs a valid constant.");
        continue;
      }
      const source = byId.get(term.source);
      if (!source) continue;
      if (!allowedMetrics(source).includes(term.metric))
        errors.add(f.label + " cannot use that calculation on " + source.label + ".");
      if (source.kind === "group" && term.metric !== "count") {
        const columns = term.metric === "sum" ? [term.column] : [term.column, term.other];
        if (columns.some((id) => !source.columns.some((c) => c.id === id && c.kind === "number")))
          errors.add(f.label + " needs numeric columns from " + source.label + ".");
      }
    }
  }
  const visited = new Set<string>();
  function visit(f: Field, path: Field[]) {
    if (path.includes(f)) {
      errors.add("Circular reference: " + [...path, f].map((a) => a.label).join(" → "));
      return;
    }
    if (visited.has(f.id)) return;
    visited.add(f.id);
    for (const id of references(f)) {
      const source = byId.get(id);
      if (source) visit(source, [...path, f]);
    }
  }
  for (const f of fields) visit(f, []);
  if (t.layout) {
    const blockIds = new Set<string>();
    for (const b of t.layout) {
      if (blockIds.has(b.id)) errors.add("Duplicate message block.");
      blockIds.add(b.id);
      if (b.kind !== "field" && b.kind !== "total") continue;
      const f = byId.get(b.source);
      if (!f) errors.add("Message layout refers to a missing field.");
      else if (f.private || f.style === "hidden")
        errors.add("Remove private or hidden field " + f.label + " from the message layout.");
      else if (b.kind === "total" && f.kind !== "calculated")
        errors.add(f.label + " has no list total.");
    }
  }
  return [...errors];
}
