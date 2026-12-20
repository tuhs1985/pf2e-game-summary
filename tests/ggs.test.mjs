import { test } from "node:test";
import assert from "node:assert/strict";
import ggs from "../docs/examples/GGS.template.json" with { type: "json" };
import { openFile, importCopy } from "../src/core/files.ts";
import * as library from "../src/core/library.ts";
import { makeDraft } from "../src/core/model.ts";

test("GGS is opt-in and imports once under its original name without session data", () => {
  const fresh = library.emptyLibrary();
  assert.deepEqual(
    library.allTemplates(fresh).map((t) => t.name),
    ["Simple Recap"],
  );
  assert.equal(library.currentDraft(fresh).template.name, "Simple Recap");
  const draft = library.currentDraft(importCopy(fresh, openFile(JSON.stringify(ggs))));
  assert.equal(draft.template.name, "Golarion Globetrotters Society");
  assert.equal(draft.template.choices[0].options.length, 23);
  assert.ok(
    Object.values(draft.answers).every((a) => !a.rows.length && !a.text && !a.selected.length),
  );
});

test("old starter drafts remain recoverable without putting the retired template in the menu", () => {
  const old = makeDraft(ggs.template);
  old.answers.event.text = "Keep this";
  const blank = makeDraft(ggs.template);
  const saved = { templates: [], drafts: [blank, old], current: blank.id };
  const updated = library.restoreLibrary(saved);
  assert.equal(library.currentDraft(updated).template.name, "Simple Recap");
  assert.equal(updated.drafts.find((d) => d.id === old.id).answers.event.text, "Keep this");
  assert.deepEqual(
    library.allTemplates(updated).map((t) => t.name),
    ["Simple Recap"],
  );
  const imported = importCopy(updated, ggs);
  assert.deepEqual(library.restoreLibrary(imported), imported);
});
