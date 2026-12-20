import { test } from "node:test";
import assert from "node:assert/strict";
import {
  makeField,
  makeTemplate,
  makeSection,
  makeRow,
  answer,
  makeExtra,
  makeSet,
  makeChoice,
  makeColumn,
} from "../src/core/model.ts";
import * as engine from "../src/core/evaluate.ts";

function inspect(f, rows, sets = [], statement = "") {
  const t = makeTemplate("Review", [makeSection("Notes", [f])]);
  t.choices = sets;
  return engine.evaluate(t, { [f.id]: answer(statement, rows) });
}

test("players preserve exact Discord IDs, reject partial or invalid entries, and ignore completely blank rows", () => {
  const f = makeField("players", "Players");
  const valid = makeRow({ name: "Liora", value: "1234567890123456789" });
  const out = inspect(f, [makeRow(), valid]);
  assert.deepEqual(out.active[f.id].rows, [valid]);
  for (const value of ["", "@display", "12", "99999999999999999999"]) {
    const error = inspect(f, [{ ...valid, value }]).issues[0];
    assert.match(error.message, /Discord/);
  }
});
test("custom choice name is required only for its own option and quantity must be positive and whole", () => {
  const set = makeSet("Medals", [
    makeChoice("Guild", { id: "g", prompt: "Guild name" }),
    makeChoice("Gold", { id: "normal" }),
  ]);
  const f = makeField("awards", "Awards", { setId: set.id });
  const entry = makeRow({ choice: "g" });
  assert.match(inspect(f, [entry], [set]).issues[0].message || "", /Guild name/);
  assert.equal(inspect(f, [{ ...entry, choice: "normal" }], [set]).issues.length, 0);
  assert.equal(inspect(f, [makeRow()], [set]).active[f.id].rows.length, 0);
  for (const qty of ["0", "-1", "1.5", ""])
    assert.ok(inspect(f, [{ ...entry, qty, name: "Artisan" }], [set]).issues.length);
});
test("bonuses are scoped to their parent, disabled adjustments have no effect and decimal totals remain exact", () => {
  const f = makeField("calculated", "XP");
  const rows = [
    makeRow({ name: "Ambush", value: "80", extras: [makeExtra({ name: "Clever", value: "20" })] }),
    makeRow({ name: "Dragon", value: "120" }),
  ];
  assert.equal(engine.sumRows(inspect(f, rows).active[f.id].rows).toString(), "220");
  assert.equal(engine.sumRows(inspect(f, rows.slice(1)).active[f.id].rows).toString(), "120");
  const deduction = makeExtra({ name: "Cost", value: "2.5", negative: true });
  const other = makeRow({ name: "Reward", value: "100", extras: [deduction] });
  assert.equal(engine.sumRows(inspect(f, [other]).active[f.id].rows).toString(), "100");
  f.negative = true;
  assert.ok(inspect(f, [other]).issues.length);
  f.decimals = true;
  assert.equal(engine.sumRows(inspect(f, [other]).active[f.id].rows).toString(), "97.5");
  assert.equal(
    engine.sumRows([makeRow({ value: "0.1" }), makeRow({ value: "0.2" })]).toString(),
    "0.3",
  );
});
test("linked list accepts only HTTP(S), permits a statement alone, and respects optional links", () => {
  const f = makeField("links", "Loot", { intro: true });
  const row = makeRow({ name: "Map" });
  assert.equal(inspect(f, [], [], "50 GP each").active[f.id].text, "50 GP each");
  for (const value of ["", "file:///tmp", "javascript:alert(1)", "https://", "https://bad name/"])
    assert.ok(inspect(f, [{ ...row, value }]).issues.length);
  assert.equal(inspect(f, [{ ...row, value: "https://example.org/map" }]).issues.length, 0);
  f.linkRequired = false;
  assert.equal(inspect(f, [row]).issues.length, 0);
});
test("custom rows keep optional cells, validate their required columns and support child details", () => {
  const f = makeField("group", "Clues", {
    nested: true,
    columns: [
      makeColumn("Clue", { required: true, id: "clue" }),
      makeColumn("Location", { id: "place" }),
    ],
  });
  const data = [
    makeRow({ cells: { clue: "Ticket" }, extras: [makeExtra({ name: "Torn" })] }),
    makeRow({ cells: { clue: "Key", place: "Pier 4" } }),
  ];
  assert.deepEqual(inspect(f, data).active[f.id].rows, data);
  assert.ok(inspect(f, [makeRow({ cells: { place: "Pier 4" } })]).issues.length);
});
