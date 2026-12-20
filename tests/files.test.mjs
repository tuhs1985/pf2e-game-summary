import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyLibrary, currentDraft } from "../src/core/library.ts";
import { globetrotters, samples } from "../src/core/starters.ts";
import { makeDraft, makeField, fieldsOf, answer, makeTemplate } from "../src/core/model.ts";
import { message } from "../src/core/message.ts";
import * as files from "../src/core/files.ts";

test("template sharing omits session, personal, preview and private data while preserving public defaults", () => {
  const t = makeTemplate("Case");
  t.sections[0].fields.push(
    makeField("text", "Public", { initial: "Default area", example: "Example only" }),
    makeField("paragraph", "Private", {
      private: true,
      initial: "Secret default",
      example: "Hidden value",
    }),
    makeField("mention", "Owner", { initial: "1234567890123456789" }),
    makeField("players", "Players"),
  );
  const draft = makeDraft(t);
  draft.answers[fieldsOf(t)[0].id] = answer("Current session");
  const data = files.shareTemplate(t);

  const json = JSON.stringify(data);
  assert.match(json, /Default area/);
  assert.doesNotMatch(
    json,
    /Secret default|1234567890123456789|Example only|Hidden value|Current session/,
  );
  const parsed = files.openFile(json);
  assert.equal(parsed.kind, "template");
  assert.deepEqual(
    fieldsOf(parsed.template).map((f) => f.label),
    ["Public", "Private", "Owner", "Players"],
  );
});
test("session transfer preserves the exact post and version under a fresh identity without replacing any draft", () => {
  const d = makeDraft(globetrotters);
  d.answers = samples(d.template);
  d.template.revision = 7;
  const original = emptyLibrary();
  const data = files.sessionFile(d);

  const imported = files.importCopy(original, files.openFile(JSON.stringify(data)));
  assert.equal(original.drafts.length, 1);
  assert.equal(imported.drafts.length, 2);
  const copy = currentDraft(imported);
  assert.equal(copy.template.revision, 7);
  assert.notEqual(copy.id, d.id);
  assert.notEqual(copy.template.id, d.template.id);
  assert.notEqual(copy.template.name, d.template.name);
  assert.equal(message(copy.template, copy.answers), message(d.template, d.answers));
  const again = files.importCopy(imported, files.openFile(JSON.stringify(data)));
  assert.equal(again.drafts.length, 3);
  assert.notEqual(currentDraft(again).template.name, copy.template.name);
});
test("invalid imports fail before any template, layout or draft can be used", () => {
  const d = makeDraft(globetrotters);
  d.answers = samples(d.template);
  for (const mutate of [
    (obj) => (obj.version = 2048),
    (obj) => (obj.kind = "script"),
    (obj) => (obj.session.template.sections[0].fields[0].script = "alert(1)"),
    (obj) => (obj.session.template.sections[0].fields[0].rule = { source: "missing", op: "empty" }),
    (obj) => (obj.session.template.sections[0].fields[0].kind = "eval"),
    (obj) => (obj.session.template.layout = [{ kind: "field", source: "players" }]),
    (obj) => (obj.session.answers.loot.rows[0].value = "javascript:alert(1)"),
    (obj) => (obj.session.answers.awards.rows[0].choice = "missing"),
    (obj) => (obj.session.answers.orphan = answer("unknown")),
    (obj) => (obj.session.template.sections[0].fields[0].id = "constructor"),
  ]) {
    const data = structuredClone(files.sessionFile(d));
    mutate(data);
    assert.throws(() => files.openFile(JSON.stringify(data)));
  }
  assert.throws(() => files.openFile("{...}"));
});
