import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { openFile } from "../src/core/files.ts";
import {
  makeField,
  makeSection,
  makeTemplate,
  blockSchema,
  answer,
  sampleAnswers,
} from "../src/core/model.ts";
import { message } from "../src/core/message.ts";
import { messageRows, removeSources } from "../src/core/lines.ts";
const t = makeTemplate("Demo", [
  makeSection(
    "Values",
    ["a", "b", "c"].map((id) => makeField("text", id, { id, style: "body" })),
  ),
]);
t.layout = ["a", "b", "c"].map((source, i) =>
  blockSchema.parse({
    kind: "field",
    source,
    joinBefore: [undefined, ", ", " | "][i],
    ...(i ? {} : { line: { label: "Game", display: "quote" } }),
    ...(i === 1 ? { partLabel: "GM", before: "(", after: ")" } : {}),
  }),
);
const render = (a = "", b = "", c = "") => message(t, { a: answer(a), b: answer(b), c: answer(c) });
test("labels and wrappers belong to surviving parts", () => {
  assert.equal(render("A", "B", "0"), "> **Game:** A, **GM:** (B) | 0");
  assert.equal(render("A", "", "0"), "> **Game:** A | 0");
  assert.equal(render("", "", "0"), "> **Game:** 0");
  assert.equal(render(), "");
  assert.equal(render("X\nY", "B"), "> **Game:** X Y, **GM:** (B)");
});
test("removing the first field retains its line boundary and formatting", () => {
  const layout = removeSources(t.layout, ["a"]);
  assert.equal(layout[0].joinBefore, undefined);
  assert.deepEqual(layout[0].line, t.layout[0].line);
});
test("curated and example layouts round-trip without rewriting IDs or output", () => {
  for (const path of [
    "templates/GGS",
    "templates/Covalon",
    "docs/examples/Salvage",
    "docs/examples/Friday-Mystery",
  ]) {
    const raw = readFileSync(path + ".template.json", "utf8");
    const { template } = openFile(raw);
    const before = JSON.stringify(template);
    const rows = messageRows(template);
    if (path.endsWith("Covalon"))
      assert.deepEqual(
        rows.map((r) => r.length),
        [1, 3, 1, 1],
      );
    if (template.layout) assert.deepEqual(rows.flat(), template.layout);
    const values = sampleAnswers(template);
    for (const format of ["discord", "plain"])
      assert.equal(
        message(template, values, format),
        message({ ...template, layout: rows.flat() }, values, format),
      );
    assert.equal(JSON.stringify(template), before);
  }
});

test("missing fields respect line visibility and literal text, in Discord and plain text", () => {
  const layout = [
    ...t.layout,
    blockSchema.parse({ kind: "text", text: "Done", joinBefore: " / " }),
  ];
  const render = (when, values, format = "discord") =>
    message(
      {
        ...t,
        layout: [{ ...layout[0], line: { when, label: "Status" } }, ...layout.slice(1)],
      },
      values,
      format,
    );
  assert.equal(render("always", {}), "**Status:** Done");
  assert.equal(render("any", {}), "");
  assert.equal(render("all", { a: answer("1") }), "");
  assert.equal(render("any", { c: answer("0") }, "plain"), "Status: 0 / Done");
  assert.equal(
    render("all", { a: answer("A"), b: answer("B"), c: answer("0") }, "plain"),
    "Status: A, GM: (B) | 0 / Done",
  );
});
test("form-order titles, multiline literals and private values cannot be joined into public output", () => {
  const example = structuredClone(t);
  example.sections[0].fields[1].title = true;
  assert.deepEqual(
    messageRows(example).map((row) => row.length),
    [1, 1, 1],
  );
  example.sections[0].fields[1].private = true;
  assert.throws(() => message(example, { b: answer("secret") }), /private/);
});

test("line labels stay inside headings and quotes and avoid nested bold", () => {
  for (const [style, display, expected] of [
    ["bold", "bold", "**Name: A**"],
    ["title", "normal", "# **Name:** **A**"],
    ["quote", "quote", "> **Name:** A"],
    ["code", "normal", "**Name:**\n```\nA\n```"],
  ]) {
    const sample = structuredClone(t);
    const field = sample.sections[0].fields[0];
    field.style = style;
    if (style === "quote") field.kind = "paragraph";
    sample.layout = [{ ...t.layout[0], line: { label: "Name", display } }];
    assert.equal(message(sample, { a: answer("A") }), expected);
  }
});
