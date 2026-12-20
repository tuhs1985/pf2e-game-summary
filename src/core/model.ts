import { z } from "zod";

// File identifiers also appear in form controls and lookup tables.
export const idSchema = z
  .string()
  .regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/)
  .refine((id) => !(id in Object.prototype));
export function uid() {
  // randomUUID is unavailable when a phone opens a dev server over HTTP.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return "i" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
export const limits = {
  text: 2000,
  longText: 100000,
  name: 180,
  rows: 1000,
  extras: 300,
  fields: 500,
};
const text = z.string().max(limits.text);
const longText = z.string().max(limits.longText);
const name = z.string().trim().min(1).max(limits.name);
const flag = z.boolean().default(false);
const str = text.default("");
const freshId = idSchema.default(uid);
const choiceSchema = z.strictObject({
  id: freshId,
  label: name,
  group: str,
  icon: str,
  print: str,
  prompt: str,
});
export const setSchema = z.strictObject({
  id: freshId,
  name,
  options: z.array(choiceSchema).max(500),
});
export type Choice = z.infer<typeof choiceSchema>;
export type ChoiceSet = z.infer<typeof setSchema>;
export const makeChoice = (label: string, props: Partial<Choice> = {}) =>
  choiceSchema.parse({ label, ...props });
export const makeSet = (name: string, options: Choice[] = []) => setSchema.parse({ name, options });

export const kindLabels = {
  text: "Text",
  paragraph: "Paragraph",
  number: "Number",
  date: "Date",
  toggle: "Checkbox",
  choice: "Dropdown",
  multi: "Multiple choice",
  link: "Link",
  mention: "Discord mention",
  instruction: "Instructions",
  group: "Custom list",
  players: "Players",
  awards: "Choice + quantity",
  calculated: "Calculated List",
  links: "Linked List",
  formula: "Calculation",
};
const kind = z.enum(
  Object.keys(kindLabels) as [keyof typeof kindLabels, ...(keyof typeof kindLabels)[]],
);
export type Kind = keyof typeof kindLabels;
export const usesSet = (k: Kind) => k === "choice" || k === "multi" || k === "awards";
export const isList = (k: Kind) =>
  ["players", "group", "calculated", "awards", "links"].includes(k);
const ruleSchema = z.strictObject({
  source: idSchema,
  op: z.enum(["filled", "empty", "equals", "different"]),
  target: str,
});
export type Rule = z.infer<typeof ruleSchema>;
export const operandSchema = z.strictObject({
  op: z.enum(["add", "subtract", "multiply", "divide"]).default("add"),
  metric: z
    .enum(["value", "count", "sum", "literal", "product", "difference", "ratio"])
    .default("value"),
  source: str,
  column: str,
  other: str,
  constant: str,
});
export type Operand = z.infer<typeof operandSchema>;
export const columnSchema = z.strictObject({
  id: freshId,
  label: name,
  kind: z
    .enum(["text", "number", "date", "link", "choice", "mention", "toggle", "paragraph"])
    .default("text"),
  setId: str,
  required: flag,
  initial: str,
  example: str,
  help: str,
  placeholder: str,
});
export type Column = z.infer<typeof columnSchema>;
export const makeColumn = (label: string, props: Partial<Column> = {}) =>
  columnSchema.parse({ label, ...props });

export const fieldSchema = z.strictObject({
  id: freshId,
  label: name,
  kind,
  help: str,
  placeholder: str,
  example: str,
  initial: str,
  required: flag,
  private: flag,
  collapsed: flag,
  carry: flag,
  rule: ruleSchema.optional(),
  setId: str,
  // Message formatting common to every template.
  style: z.enum(["label", "body", "title", "bold", "italic", "code", "hidden"]).default("label"),
  emoji: str,
  printLabel: str,
  tight: flag,
  fallback: str,
  addLabel: text.default("Add entry"),
  intro: flag,
  introLabel: text.default("Statement"),
  introHint: str,
  listFormat: z.enum(["plain", "bullets", "numbered"]).default("plain"),
  // A group can also describe a single record, e.g. an award and its issuer.
  columns: z.array(columnSchema).max(20).default([]),
  single: flag,
  separator: text.default(" — "),
  badge: flag,
  nested: flag,
  nestedLabel: text.default("Detail"),
  // Adjustment and link columns share label settings.
  nameLabel: text.default("Description"),
  valueLabel: text.default("Value"),
  unit: str,
  positive: z.boolean().default(true),
  negative: flag,
  bonus: text.default("Bonus"),
  deduction: text.default("Deduction"),
  decimals: flag,
  subtotals: flag,
  total: z.boolean().default(true),
  diff: flag,
  linkRequired: z.boolean().default(true),
  quantity: flag,
  suppress: z.boolean().default(true),
  terms: z.array(operandSchema).max(16).default([]),
  precision: z.number().int().min(0).max(10).default(2),
  rounding: z.enum(["nearest", "up", "down"]).default("nearest"),
});
export type Field = z.infer<typeof fieldSchema>;
export const sectionSchema = z.strictObject({
  id: freshId,
  name,
  help: str,
  collapsed: flag,
  fields: z.array(fieldSchema).max(150).default([]),
});
export type Section = z.infer<typeof sectionSchema>;
export const blockSchema = z.strictObject({
  id: freshId,
  kind: z.enum(["field", "heading", "text", "divider", "break", "total", "code"]),
  source: str,
  text: str,
  tight: flag,
  emphasis: z.enum(["none", "bold", "italic"]).default("none"),
});
export type Block = z.infer<typeof blockSchema>;
export const templateSchema = z.strictObject({
  id: freshId,
  revision: z.number().int().positive().default(1),
  name,
  sections: z.array(sectionSchema).max(60),
  choices: z.array(setSchema).max(100).default([]),
  layout: z.array(blockSchema).max(600).nullable().default(null),
});
export type Template = z.infer<typeof templateSchema>;

export const adjustmentSchema = z.strictObject({
  id: freshId,
  name: str,
  value: str,
  negative: flag,
});
export type Adjustment = z.infer<typeof adjustmentSchema>;
export const rowSchema = z.strictObject({
  id: freshId,
  name: str,
  value: str,
  qty: text.default("1"),
  choice: str,
  cells: z.record(idSchema, longText).default({}),
  extras: z.array(adjustmentSchema).max(limits.extras).default([]),
});
export type Row = z.infer<typeof rowSchema>;
export const answerSchema = z.strictObject({
  text: longText.default(""),
  selected: z.array(idSchema).max(500).default([]),
  rows: z.array(rowSchema).max(limits.rows).default([]),
});
export const answersSchema = z.record(idSchema, answerSchema);
export type Answer = z.infer<typeof answerSchema>;
export type Answers = z.infer<typeof answersSchema>;
export const draftSchema = z.strictObject({
  id: freshId,
  template: templateSchema,
  answers: answersSchema,
  updated: z.number().int().nonnegative(),
  format: z.enum(["discord", "plain"]).default("discord"),
});
export type Draft = z.infer<typeof draftSchema>;

export function makeField(kind: Kind, label: string, props: Partial<Field> = {}): Field {
  const special: Partial<Record<Kind, Partial<Field>>> = {
    players: {
      addLabel: "Add player",
      nameLabel: "Name",
      valueLabel: "Discord user ID",
      style: "body",
    },
    group: { columns: [makeColumn("Name", { required: true })] },
    links: {
      addLabel: "Add item",
      nameLabel: "Item name",
      valueLabel: "Item URL",
      listFormat: "bullets",
    },
    instruction: { style: "hidden" },
    toggle: { style: "body" },
  };
  return fieldSchema.parse({ kind, label, ...special[kind], ...props });
}
export const makeSection = (name: string, fields: Field[] = []) =>
  sectionSchema.parse({ name, fields });
export const makeTemplate = (
  name: string,
  sections = [makeSection("Game Information")],
): Template => templateSchema.parse({ name, sections });
export const fieldsOf = (t: Template) => t.sections.flatMap((s) => s.fields);
export const makeRow = (props: Partial<Row> = {}) => rowSchema.parse(props);
export const answer = (text = "", rows: Row[] = [], selected: string[] = []): Answer => ({
  text,
  rows,
  selected,
});
export const makeExtra = (props: Partial<Adjustment> = {}) => adjustmentSchema.parse(props);

export function newRow(f: Field) {
  return makeRow({ cells: Object.fromEntries(f.columns.map((c) => [c.id, c.initial])) });
}
export function initialAnswer(f: Field): Answer {
  if (f.kind === "multi") return answer("", [], f.initial ? f.initial.split(",") : []);
  if (f.kind === "group" && f.single && f.columns.some((c) => c.initial))
    return answer("", [newRow(f)]);
  return answer(f.initial);
}
export function makeDraft(
  t: Template,
  previous?: Draft,
  carry: { campaign: boolean; roster: boolean } = { campaign: false, roster: false },
): Draft {
  const answers: Answers = {};
  for (const f of fieldsOf(t)) {
    const keep =
      (f.kind === "players" && carry.roster) || (f.kind === "text" && f.carry && carry.campaign);
    const prior = previous && fieldsOf(previous.template).find((p) => p.id === f.id);
    const old =
      previous?.template.id === t.id &&
      keep &&
      prior?.kind === f.kind &&
      (!prior.private || f.private)
        ? previous.answers[f.id]
        : undefined;
    answers[f.id] = old ? structuredClone(old) : initialAnswer(f);
  }
  return {
    id: uid(),
    updated: Date.now(),
    template: structuredClone(t),
    answers,
    format: "discord",
  };
}
export function nextRevision(t: Template): Template {
  return { ...structuredClone(t), revision: t.revision + 1 };
}
export function duplicateField(f: Field): Field {
  const copy = structuredClone(f);
  copy.id = uid();
  copy.columns.forEach((c) => {
    c.id = uid();
  });
  return copy;
}
export function duplicateSection(s: Section): Section {
  const fields = s.fields.map(duplicateField);
  const ids = new Map<string, string>();
  s.fields.forEach((f, i) => {
    ids.set(f.id, fields[i].id);
    f.columns.forEach((c, j) => ids.set(c.id, fields[i].columns[j].id));
  });
  const remap = (id: string) => ids.get(id) ?? id;
  for (const f of fields) {
    if (f.rule) f.rule.source = remap(f.rule.source);
    for (const term of f.terms) {
      term.source = remap(term.source);
      term.column = remap(term.column);
      term.other = remap(term.other);
    }
  }
  return { ...s, id: uid(), fields };
}
export function moveField(t: Template, id: string, sectionId: string, index: number) {
  const dest = t.sections.find((s) => s.id === sectionId);
  const src = t.sections.find((s) => s.fields.some((f) => f.id === id));
  if (!src || !dest) return;
  const [f] = src.fields.splice(
    src.fields.findIndex((f) => f.id === id),
    1,
  );
  dest.fields.splice(index, 0, f);
}

export function sampleAnswers(t: Template): Answers {
  const values: Answers = {};
  for (const f of fieldsOf(t)) {
    const a = initialAnswer(f);
    if (f.kind === "group") {
      const row = newRow(f);
      for (const c of f.columns) row.cells[c.id] = c.example || c.initial;
      if (Object.values(row.cells).some(Boolean)) a.rows = [row];
    } else if (f.kind === "multi" && f.example) a.selected = f.example.split(",");
    else if (f.example && !isList(f.kind)) a.text = f.example;
    values[f.id] = a;
  }
  return values;
}
