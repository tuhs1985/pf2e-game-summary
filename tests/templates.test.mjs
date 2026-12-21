import { test } from "node:test";
import assert from "node:assert/strict";
import {
  makeField,
  makeTemplate,
  makeDraft,
  makeColumn,
  makeChoice,
  makeSet,
  newRow,
  duplicateSection,
  duplicateField,
  moveField,
  sampleAnswers,
  nextRevision,
} from "../src/core/model.ts";

test("dates use local calendar days for fresh sessions and rows without freezing a template", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2028, 1, 29, 23, 59) });
  const template = makeTemplate("Travel");
  const day = makeField("date", "Day", { example: "2025-04-01" });
  const fixed = makeField("date", "Fixed", { initial: "2020-10-12" });
  const col = makeColumn("Arrival", { kind: "date" });
  const stops = makeField("group", "Stops", { columns: [col] });
  template.sections[0].fields.push(day, fixed, stops);
  const first = makeDraft(template);
  assert.equal(first.answers[day.id].text, "2028-02-29");
  assert.equal(first.answers[fixed.id].text, "2020-10-12");
  assert.equal(sampleAnswers(template)[day.id].text, "2025-04-01");
  assert.deepEqual(first.answers[stops.id].rows, []);
  t.mock.timers.tick(120000);
  assert.equal(newRow(stops, template).cells[col.id], "2028-03-01");
  assert.equal(makeDraft(template, first).answers[day.id].text, "2028-03-01");
  assert.equal(first.answers[day.id].text, "2028-02-29");
  assert.equal(day.initial, "");
});

test("dropdowns follow choice order only for new answers without a configured default", () => {
  const t = makeTemplate("Locations");
  const forest = makeChoice("Forest");
  const city = makeChoice("City");
  const set = makeSet("Terrain", [forest, city]);
  t.choices.push(set);
  const field = makeField("choice", "Place", { setId: set.id, example: city.id });
  const col = makeColumn("Stop", { kind: "choice", setId: set.id });
  const route = makeField("group", "Route", { columns: [col] });
  t.sections[0].fields.push(field, route);
  const draft = makeDraft(t);
  assert.equal(draft.answers[field.id].text, forest.id);
  assert.equal(sampleAnswers(t)[field.id].text, city.id);
  assert.deepEqual(draft.answers[route.id].rows, []);
  assert.equal(newRow(route, t).cells[col.id], forest.id);
  set.options.reverse();
  assert.equal(makeDraft(t).answers[field.id].text, city.id);
  assert.equal(draft.answers[field.id].text, forest.id);
  field.initial = forest.id;
  route.columns[0].initial = forest.id;
  route.single = true;
  const fresh = makeDraft(t);
  assert.equal(fresh.answers[field.id].text, forest.id);
  assert.equal(fresh.answers[route.id].rows[0].cells[col.id], forest.id);
});

test("a new session starts with defaults only, never example values, and is a snapshot", () => {
  const template = makeTemplate("Recap");
  const campaign = makeField("text", "Campaign");
  campaign.example = "Friday";
  campaign.initial = "Home game";
  const note = makeField("paragraph", "Recap");
  note.example = "The secret in the stacks";
  template.sections[0].fields.push(campaign, note);
  const draft = makeDraft(template);
  assert.equal(draft.answers[campaign.id].text, "Home game");
  assert.equal(draft.answers[note.id].text, "");
  assert.equal(sampleAnswers(template)[campaign.id].text, "Friday");
  const edited = nextRevision(template);
  edited.sections[0].fields[0].label = "World";
  assert.equal(edited.revision, 2);
  assert.equal(edited.id, template.id);
  assert.equal(draft.template.revision, 1);
  assert.equal(draft.template.sections[0].fields[0].label, "Campaign");
});
test("section duplication rewrites internal references and moving or renaming preserves identity", () => {
  const t = makeTemplate("Test");
  const source = makeField("toggle", "Visible");
  const detail = makeField("text", "Note");
  detail.rule = { source: source.id, op: "filled", target: "" };
  t.sections[0].fields.push(source, detail);
  const copy = duplicateSection(t.sections[0]);
  t.sections.push(copy);
  assert.notEqual(copy.id, t.sections[0].id);
  assert.notEqual(copy.fields[0].id, source.id);
  assert.equal(copy.fields[1].rule.source, copy.fields[0].id);
  const single = duplicateField(detail);
  assert.notEqual(single.id, detail.id);
  assert.equal(single.rule.source, source.id);
  source.label = "Show this";
  moveField(t, source.id, copy.id, 1);
  assert.equal(copy.fields[1].id, detail.rule.source);
  assert.equal(copy.fields[1].label, "Show this");
  assert.equal(t.sections[0].fields[0].id, detail.id);
});
