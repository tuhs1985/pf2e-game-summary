import { test } from "node:test";
import assert from "node:assert/strict";
import {
  makeField,
  makeTemplate,
  makeRow,
  answer,
  makeDraft,
  nextRevision,
  makeColumn,
  fieldsOf,
  uid,
} from "../src/core/model.ts";
import { sessionFile, shareTemplate, openFile } from "../src/core/files.ts";
import { globetrotters } from "./ggs.mjs";
import { sampleAnswers } from "../src/core/model.ts";

function template(...fields) {
  const t = makeTemplate("Checks");
  t.sections[0].fields = fields;
  return t;
}
const load = (file) => openFile(JSON.stringify(file));

test("single-record fields have independent row identities even with the same local row key", () => {
  const t = template(
    ...["one", "two"].map((id) =>
      makeField("group", id, {
        id,
        single: true,
        columns: [makeColumn("Name", { id: id + "name" })],
      }),
    ),
  );
  const d = makeDraft(t);
  for (const id of ["one", "two"])
    d.answers[id] = answer("", [makeRow({ id: "record", cells: { [id + "name"]: id } })]);
  assert.deepEqual(load(sessionFile(d)).session, d);
  d.answers.one.rows.push(makeRow());
  assert.throws(() => load(sessionFile(d)), /single|one/i);
});

test("a session file must contain its original identities and valid data for each control", () => {
  const t = template(
    makeField("players", "Players", { id: "players" }),
    makeField("date", "When", { id: "date" }),
    makeField("toggle", "On", { id: "on" }),
  );
  const d = makeDraft(t);
  d.answers.players.rows.push(makeRow());
  d.answers.date.text = "2024-02-29";
  assert.deepEqual(load(sessionFile(d)).session, d);
  for (const breakIt of [
    (x) => delete x.id,
    (x) => delete x.answers.players.rows[0].id,
    (x) => (x.answers.date.text = "2025-02-29"),
    (x) => (x.answers.on.text = "false"),
    (x) => x.answers.players.rows.push(structuredClone(x.answers.players.rows[0])),
    (x) => x.answers.players.rows[0].extras.push({ id: "child", name: "invisible adjustment" }),
  ]) {
    const copy = structuredClone(d);
    breakIt(copy);
    assert.throws(() => load(sessionFile(copy)));
  }
});

test("imports reject invalid defaults and unsupported operations before saving", () => {
  for (const field of [
    makeField("number", "Amount", { initial: "10 coins" }),
    makeField("date", "Date", { initial: "next Tuesday" }),
    makeField("toggle", "Option", { initial: "false" }),
    makeField("formula", "Total", {
      terms: [{ metric: "literal", constant: "4", source: "unknown" }],
    }),
    makeField("players", "Roster", { nameLabel: "  " }),
  ])
    assert.throws(() => load(shareTemplate(template(field))), undefined, field.kind);
});

test("reusing campaign data never turns old private values into public defaults", () => {
  const t = template(makeField("text", "GM-only area", { id: "name", carry: true, private: true }));
  const d = makeDraft(t);
  d.answers.name = answer("Hidden source");
  const revised = nextRevision(t);
  fieldsOf(revised)[0].private = false;
  const fresh = makeDraft(revised, d, { roster: true, campaign: true });
  assert.equal(fresh.answers.name.text, "");
});

test("changing an imported field type discards mismatched preview rows", () => {
  const t = structuredClone(globetrotters);
  t.sections[1].fields[2] = makeField("text", "Log", { id: "xp", example: "New log" });
  assert.deepEqual(sampleAnswers(t).xp, answer("New log"));
});

test("unique identities are available on a phone connected over local HTTP", () => {
  Object.defineProperty(globalThis.crypto, "randomUUID", { configurable: true, value: undefined });
  try {
    const ids = Array.from({ length: 50 }, () => uid());
    assert.equal(new Set(ids).size, 50);
    assert.ok(ids.every((id) => /^[a-z][0-9a-f-]{32,}$/i.test(id)));
  } finally {
    delete globalThis.crypto.randomUUID;
  }
});
