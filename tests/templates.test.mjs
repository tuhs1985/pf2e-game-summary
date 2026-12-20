import { test } from "node:test";
import assert from "node:assert/strict";
import {
  makeField,
  makeTemplate,
  makeDraft,
  duplicateSection,
  duplicateField,
  moveField,
  sampleAnswers,
  nextRevision,
} from "../src/core/model.ts";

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
