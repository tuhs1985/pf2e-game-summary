import { test } from "node:test";
import assert from "node:assert/strict";
import v1 from "./v1.json" with { type: "json" };
import {
  makeField,
  makeSection,
  makeTemplate,
  makeColumn,
  answer,
  makeRow,
  makeDraft,
  blockSchema,
  fieldsOf,
  makeSet,
  makeChoice,
} from "../src/core/model.ts";
import * as output from "../src/core/message.ts";
import { globetrotters, samples } from "./ggs.mjs";

test("Globetrotters produces both captured V1 posts including all whitespace", () => {
  const t = globetrotters;
  const values = samples();
  assert.equal(output.message(t, values), v1.full);
  assert.equal(output.message(t, { game: values.game, event: values.event }), v1.minimal);
  assert.equal(output.message(t, { event: answer("Recap.") }), "# **Game Summary**\n\nRecap.");
  assert.equal(t.choices[0].options.length, 23);
  assert.deepEqual(
    [...new Set(t.choices[0].options.map((c) => c.group))],
    ["Quest", "Planar", "Guild", "Event"],
  );
  const fresh = makeDraft(t);
  assert.ok(
    Object.values(fresh.answers).every((a) => !a.text && !a.rows.length && !a.selected.length),
  );
});
test("inline players preserve exact mentions, skip empty rows and keep names paired", () => {
  const t = structuredClone(globetrotters);
  const players = fieldsOf(t).find((f) => f.kind === "players");
  const data = samples();
  data.players.rows.push(makeRow(), makeRow({ name: "Kai", value: "9876543210987654321" }));
  const pair = "<@1234567890123456789> as *Liora*, <@9876543210987654321> as *Kai*";
  assert.ok(output.message(t, data).includes(pair.replace(", ", "\n")));
  players.listFormat = "inline";
  assert.ok(output.message(t, data).includes(pair));
  assert.ok(
    output
      .message(t, data, "plain")
      .includes("@1234567890123456789 as Liora, @9876543210987654321 as Kai"),
  );
  assert.equal(output.message(t, samples()), v1.full);
});
test("paragraph quotes preserve blank lines and end before the next field", () => {
  const t = makeTemplate("Quotes", [
    makeSection("Session", [
      makeField("paragraph", "Recap", { id: "recap", style: "quote" }),
      makeField("text", "Next", { id: "next", style: "body" }),
    ]),
  ]);
  const data = { recap: answer("First\n\nSecond *line*"), next: answer("Next") };
  assert.equal(output.message(t, data), "> First\n> \n> Second \\*line\\*\n\nNext");
  assert.equal(output.message(t, data, "plain"), "First\n\nSecond *line*\n\nNext");
  assert.equal(output.message(t, { next: data.next }), "Next");
});
test("titles and surrounding text compose with emphasis and leave empty fields out", () => {
  const t = makeTemplate("XP");
  const f = makeField("number", "XP", {
    id: "xp",
    title: true,
    style: "italic",
    beforeText: "The party earned ",
    afterText: " XP each.",
  });
  t.sections[0].fields.push(f);
  const data = { xp: answer("250") };
  assert.equal(output.message(t, {}), "");
  assert.equal(output.message(t, data), "# *The party earned 250 XP each.*");
  assert.equal(output.message(t, data, "plain"), "The party earned 250 XP each.");
  f.title = false;
  assert.equal(output.message(t, data), "*The party earned 250 XP each.*");
  f.style = "body";
  f.title = true;
  assert.equal(output.message(t, data), "# The party earned 250 XP each.");
  f.beforeText = "@everyone ";
  assert.doesNotMatch(output.message(t, data), /@everyone/);
});
test("a standalone loot statement remains when items are removed, and an empty section disappears", () => {
  const t = globetrotters;
  const data = { event: answer("Recap"), loot: answer("Everyone receives 50 GP") };
  assert.match(output.message(t, data), /💰 \*\*Loot\*\* 💰\nEveryone receives 50 GP$/);
  data.loot.text = "";
  assert.doesNotMatch(output.message(t, data), /💰|Loot/);
});
test("mystery clues omit empty separators, preserve child details, and exclude private GM notes", () => {
  const t = makeTemplate("Mystery", [
    makeSection("Friday", [
      makeField("group", "Clues", {
        id: "clues",
        nested: true,
        columns: [
          makeColumn("Clue", { id: "clue", required: true }),
          makeColumn("Location", { id: "place" }),
        ],
      }),
      makeField("paragraph", "GM notes", { id: "secret", private: true }),
    ]),
  ]);
  const data = {
    clues: answer("", [
      makeRow({ cells: { clue: "Brass key", place: "Pier 4" } }),
      makeRow({ cells: { clue: "Torn ticket" }, extras: [{ name: "Ink stain" }] }),
    ]),
    secret: answer("Private marker"),
  };
  assert.equal(
    output.message(t, data, "plain"),
    "Clues\nBrass key — Pier 4\nTorn ticket\n  • Ink stain",
  );
  assert.doesNotMatch(output.message(t, data), /Private marker|GM notes/);
  t.layout = [blockSchema.parse({ kind: "field", source: "secret" })];
  assert.throws(() => output.message(t, data), /private/i);
});
test("empty fields show a heading or replacement without changing values or visibility", () => {
  const t = makeTemplate("Empty", [
    makeSection("Info", [
      makeField("text", "Town", { id: "town", showEmpty: true, printLabel: "Location" }),
      makeField("links", "Loot", { id: "loot", showEmpty: true, emptyText: "None" }),
      makeField("number", "XP", { id: "xp", showEmpty: true, emptyText: "Pending" }),
      makeField("text", "Secret", { private: true, showEmpty: true }),
      makeField("text", "Skipped", { style: "hidden", showEmpty: true }),
      makeField("text", "Nearby", { showEmpty: true, rule: { source: "town", op: "filled" } }),
    ]),
  ]);
  assert.equal(output.message(t, {}), "**Location**\n\n**Loot**\nNone\n\n**XP** — Pending");
  assert.equal(output.message(t, {}, "plain"), "Location\n\nLoot\nNone\n\nXP — Pending");
  assert.match(output.message(t, { xp: answer("0") }), /XP\*\* — 0$/);
  const xp = fieldsOf(t).find((f) => f.id === "xp");
  xp.showEmpty = false;
  assert.doesNotMatch(output.message(t, {}), /Pending|XP/);
});
test("message order, emphasis, dividers and breaks follow layout while empty blocks disappear", () => {
  const t = makeTemplate("Custom", [
    makeSection("Section", [
      makeField("text", "Town", { id: "town" }),
      makeField("text", "Notes", { id: "notes" }),
    ]),
  ]);
  t.layout = [
    { kind: "heading", text: "Report" },
    { kind: "field", source: "notes" },
    { kind: "divider" },
    { kind: "text", text: "Where", emphasis: "italic" },
    { kind: "field", source: "town", tight: true },
  ].map((b) => blockSchema.parse(b));
  assert.equal(
    output.message(t, { town: answer("Otari") }),
    "# **Report**\n\n---\n\n*Where*\n**Town** — Otari",
  );
  assert.equal(output.message(t, {}), "");
});
test("date and dropdowns share a line without dangling separators or joining earlier rows", () => {
  const set = makeSet("Options", [
    makeChoice("Exploration", { id: "explore" }),
    makeChoice("Forest", { id: "forest" }),
  ]);
  const t = makeTemplate("Day", [
    makeSection("Info", [
      makeField("date", "Date", { id: "date", style: "body" }),
      makeField("choice", "Activity", { id: "activity", setId: set.id, style: "body" }),
      makeField("choice", "Location", {
        id: "place",
        setId: set.id,
        style: "body",
        initial: "forest",
      }),
    ]),
  ]);
  t.choices.push(set);
  t.layout = [
    { kind: "text", text: "Session" },
    { kind: "field", source: "date" },
    { kind: "field", source: "activity", joinBefore: " | " },
    { kind: "field", source: "place", joinBefore: " / " },
  ].map((b) => blockSchema.parse(b));
  const date = answer("2026-12-20"),
    activity = answer("explore"),
    place = answer("forest");
  for (const format of ["discord", "plain"]) {
    const render = (answers) => output.message(t, answers, format);
    assert.equal(render({ date, activity, place }), "Session\n\n2026-12-20 | Exploration / Forest");
    assert.equal(render({ date, activity: answer(), place }), "Session\n\n2026-12-20 / Forest");
    assert.equal(render({ date: answer(), activity, place }), "Session\n\nExploration / Forest");
    assert.equal(render({ date }), "Session\n\n2026-12-20 | Exploration / Forest");
    assert.equal(render({ date: answer(), activity: answer(), place: answer() }), "");
    const draft = makeDraft(t);
    assert.equal(
      render(draft.answers),
      "Session\n\n" + draft.answers.date.text + " | Exploration / Forest",
    );
  }
  assert.throws(() => blockSchema.parse({ kind: "field", joinBefore: "\n" }));
});
test("choices can display and print different labels with no mention from ordinary text", () => {
  const choices = makeSet("Medals", [
    makeChoice("Silver", { print: "Honor", icon: "🥈", id: "silver" }),
  ]);
  const t = makeTemplate("Awards", [
    makeSection("Info", [
      makeField("multi", "Medals", { id: "medal", setId: choices.id }),
      makeField("text", "Note", { id: "note" }),
    ]),
  ]);
  t.choices.push(choices);
  const text = output.message(t, {
    medal: answer("", [], ["silver"]),
    note: answer("@everyone <@1234567890123456789>"),
  });
  assert.ok(text.includes("🥈 Honor"));
  assert.doesNotMatch(text, /Silver|@everyone|<@1234567890123456789>/);
});
test("a public result cannot use a private amount even with the display label removed", () => {
  const t = makeTemplate("Secret", [
    makeSection("Info", [
      makeField("number", "Secret", { private: true, id: "secret" }),
      makeField("formula", "Combined", { terms: [{ source: "secret" }] }),
    ]),
  ]);
  assert.throws(() => output.message(t, { secret: answer("3579") }), /private/i);
});
test("plain output prints useful URLs and totals without Discord or diff formatting", () => {
  const t = globetrotters;
  const text = output.message(t, samples(), "plain");
  assert.match(text, /Map.*https:\/\/example.org\/map/);
  assert.match(text, /total 220 XP/);
  assert.doesNotMatch(text, /\*\*|```|<@/);
  assert.ok(fieldsOf(t).some((f) => f.kind === "calculated"));
});

test("a shared Guild prompt still prints the option name in a dropdown or checklist", () => {
  const t = makeTemplate("Awards", [
    makeSection("Results", [
      makeField("choice", "Title", { id: "title", setId: "ribbons" }),
      makeField("multi", "Honors", { id: "honors", setId: "ribbons" }),
    ]),
  ]);
  t.choices = structuredClone(globetrotters.choices);
  const post = output.message(
    t,
    { title: answer("guild"), honors: answer("", [], ["guild"]) },
    "plain",
  );
  assert.equal(post, "Title — :ribbon_guild: Guild\n\nHonors — :ribbon_guild: Guild");
});

test("a custom layout omits headings and dividers for empty fields between populated groups", () => {
  const t = makeTemplate("Ordered", [
    makeSection(
      "Rows",
      ["first", "middle", "last"].map((id) => makeField("text", id, { id, style: "body" })),
    ),
  ]);
  t.layout = ["first", "middle", "last"]
    .flatMap((id, i) => [
      ...(i ? [{ kind: "divider" }] : []),
      { kind: "heading", text: "Group " + id },
      { kind: "field", source: id },
    ])
    .map((b) => blockSchema.parse(b));
  const values = { first: answer("A"), last: answer("B") };
  assert.equal(output.message(t, values, "plain"), "Group first\n\nA\n\n---\n\nGroup last\n\nB");
});

test("all 23 ribbon labels, groups and server codes are available after import", () => {
  const t = globetrotters;
  const expected = {
    Quest: "Combat Social Deception Stealth Transport Research Duel Exploration",
    Planar: "Air Wood Water Metal Earth Fire Draconic Vitality Void Outsider",
    Guild: "Guild",
    Event: "Spring Summer Autumn Winter",
  };
  for (const [group, labels] of Object.entries(expected)) {
    const names = labels.split(" ");
    const choices = t.choices[0].options.filter((o) => o.group === group);
    assert.deepEqual(
      choices.map((o) => o.label),
      names,
    );
    const rows = choices.map((o, i) =>
      makeRow({ choice: o.id, qty: String(i + 1), name: o.label === "Guild" ? "Artisan" : "" }),
    );
    const post = output.message(t, { awards: answer("", rows) });
    const lines = names.map(
      (name, i) =>
        i + 1 + " :ribbon_" + name.toLowerCase() + ": " + (name === "Guild" ? "Artisan" : name),
    );
    assert.ok(post.endsWith(lines.join("\n")));
  }
});

test("numbered links, preview control, quantities and an independent total work in custom posts", () => {
  const items = makeField("links", "Evidence", {
    id: "items",
    suppress: false,
    quantity: true,
    listFormat: "numbered",
  });
  const list = makeField("calculated", "Supplies", {
    id: "supplies",
    decimals: true,
    negative: true,
    unit: "bags",
    subtotals: true,
    total: false,
  });
  const t = makeTemplate("Stores", [makeSection("Camp", [items, list])]);
  const data = {
    items: answer("", [
      makeRow({ name: "Manifest", value: "https://example.org/page(1)", qty: "3" }),
    ]),
    supplies: answer("", [
      makeRow({
        name: "Load",
        value: "100",
        extras: [{ name: "Spoilage", negative: true, value: "2.5" }],
      }),
    ]),
  };
  const post = output.message(t, data);
  assert.match(post, /1\. \[Manifest\]\(https:\/\/example.org\/page%281%29\) × 3/);
  assert.match(post, /- Spoilage -2\.5 bags\n\(subtotal 97\.5 bags\)/);
  assert.doesNotMatch(post, /\(total/);
  t.layout = [blockSchema.parse({ kind: "total", source: "supplies" })];
  assert.equal(output.message(t, data, "plain"), "Supplies — 97.5 bags");
});
