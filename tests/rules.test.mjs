import { test } from "node:test";
import assert from "node:assert/strict";
import {
  makeField,
  makeTemplate,
  makeSection,
  makeRow,
  operandSchema,
  makeColumn,
  answer,
} from "../src/core/model.ts";
import * as engine from "../src/core/evaluate.ts";

const setup = (...fields) => makeTemplate("Test", [makeSection("Game", fields)]);
const term = (source, op = "add", metric = "value", extra = {}) =>
  operandSchema.parse({ source, op, metric, ...extra });
const visible = (source) => ({ source, op: "filled", target: "" });

test("cycles and dangling rules identify the field that needs repair", () => {
  const a = makeField("text", "Town", { id: "a", rule: visible("b") });
  const b = makeField("text", "Road", { id: "b", rule: visible("a") });
  assert.match(String(engine.validateTemplate(setup(a, b))), /Town.*Road|Road.*Town/);
  assert.match(String(engine.validateTemplate(setup(a))), /Town.*missing/i);
});
test("a private dependency cannot control or contribute to a public result", () => {
  const a = makeField("number", "Secret", { id: "a", private: true });
  const b = makeField("formula", "Hidden", { id: "b", private: true, terms: [term("a")] });
  const publicField = makeField("text", "Reveal", { rule: visible("b") });
  const derived = makeField("formula", "Public", { terms: [term("b")] });
  assert.match(String(engine.validateTemplate(setup(a, b, publicField))), /private/i);
  assert.match(String(engine.validateTemplate(setup(a, b, derived))), /private/i);
});
test("a hidden required field retains its value without validating or contributing to a sum", () => {
  const t = setup(
    makeField("number", "Base", { id: "base" }),
    makeField("toggle", "Bonus?", { id: "on" }),
    makeField("number", "Bonus", { required: true, id: "extra", rule: visible("on") }),
    makeField("formula", "Total", { id: "result", terms: [term("base"), term("extra")] }),
  );
  const values = { base: answer("7"), extra: answer("3") };
  const hidden = engine.evaluate(t, values);
  assert.equal(hidden.active.result.text, "7");
  assert.equal(hidden.active.extra, undefined);
  assert.equal(hidden.issues.length, 0);
  assert.equal(values.extra.text, "3");
  assert.equal(engine.evaluate(t, { ...values, on: answer("yes") }).active.result.text, "10");
});
test("salvage split recalculates from nonblank rows and rejects zero crew", () => {
  const crew = makeField("players", "Crew", { id: "crew" });
  const t = setup(
    crew,
    makeField("number", "Gross", { id: "gross" }),
    makeField("number", "Expenses", { id: "cost" }),
    makeField("formula", "Share", {
      id: "share",
      terms: [term("gross"), term("cost", "subtract"), term("crew", "divide", "count")],
    }),
  );
  const values = {
    gross: answer("100"),
    cost: answer("10"),
    crew: answer(
      "",
      [1, 2, 3]
        .map((n) => makeRow({ name: "Player " + n, value: "123456789012345678" + n }))
        .concat(makeRow()),
    ),
  };
  assert.equal(engine.evaluate(t, values).active.share.text, "30");
  values.crew.rows.shift();
  assert.equal(engine.evaluate(t, values).active.share.text, "45");
  values.crew.rows = [];
  const zero = engine.evaluate(t, values);
  assert.match(zero.issues[0].message, /Crew.*zero|zero.*Crew/i);
  assert.ok(!zero.active.share.text);
});
test("decimal row products round once at the selected precision", () => {
  const list = makeField("group", "Salvage", {
    id: "items",
    columns: [
      makeColumn("Price", { kind: "number", id: "price" }),
      makeColumn("Count", { kind: "number", id: "qty" }),
    ],
  });
  const calc = makeField("formula", "Gross", {
    id: "gross",
    precision: 2,
    terms: [term("items", "add", "product", { column: "price", other: "qty" })],
  });
  const rows = [makeRow({ cells: { price: "0.335", qty: "3" } })];
  assert.equal(
    engine.evaluate(setup(list, calc), { items: answer("", rows) }).active.gross.text,
    "1.01",
  );
});
