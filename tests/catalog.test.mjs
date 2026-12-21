import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { catalogNames, curatedTemplate, templateUrl } from "../src/core/catalog.ts";
import { makeDraft } from "../src/core/model.ts";
import { sessionFile, limitBytes } from "../src/core/files.ts";

test("the curated folder contains valid blank templates and never imports sessions", async () => {
  const names = (await readdir("templates")).filter((name) => name.endsWith(".template.json"));
  for (const name of names) {
    const file = curatedTemplate(await readFile("templates/" + name, "utf8"));
    assert.equal(file.kind, "template");
    assert.throws(
      () => curatedTemplate(JSON.stringify(sessionFile(makeDraft(file.template)))),
      /template/i,
    );
    assert.match(templateUrl(name), /\/main\/templates\//);
  }
});

test("the catalog lists only eligible files and ignores remote links", () => {
  const item = {
    type: "file",
    size: 128,
    name: "My Game.template.json",
    download_url: "https://example.org",
  };
  assert.deepEqual(
    catalogNames([
      item,
      null,
      { ...item, type: "dir" },
      { ...item, size: limitBytes + 1 },
      { ...item, name: "notes.md" },
      { ...item, name: "../other.template.json" },
      { ...item, name: "draft.session.json" },
    ]),
    [item.name],
  );
  assert.equal(
    templateUrl(item.name),
    "https://raw.githubusercontent.com/tuhs1985/pf2e-game-summary/main/templates/My%20Game.template.json",
  );
  assert.throws(() => templateUrl("../other.template.json"));
  assert.throws(() => catalogNames({ message: "not a list" }));
});
