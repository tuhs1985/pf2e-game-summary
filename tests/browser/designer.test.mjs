import { test } from "node:test";
import assert from "node:assert/strict";
import { button, click, screen, label, fill, copies, fits } from "./helpers.mjs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { openFile } from "../../src/core/files.ts";

async function exportExample(p, slug) {
  await click(p, "Files");
  await click(p, "Share template");
  const event = p.waitForEvent("download");
  await click(p, "Download file");
  const data = await readFile(await (await event).path(), "utf8");
  const parsed = openFile(data);
  assert.equal(parsed.kind, "template");
  assert.doesNotMatch(data, /Hidden marker|The Empty Ferry|Brass key|Torn ticket|Crew [1-3]/);
  if (process.env.WRITE_EXAMPLES) {
    await mkdir("docs/examples", { recursive: true });
    await writeFile("docs/examples/" + slug + ".template.json", data + "\n");
  }
}
const dialog = (p) => p.getByRole("dialog");
const choose = (p, name, option) => label(p, name).selectOption({ label: option });
async function save(p) {
  const d = dialog(p);
  await fits(p);
  await click(d, "Save");
  await d.waitFor({ state: "hidden" });
}
async function add(p, name, kind) {
  await click(p, "+ Add field");
  const d = dialog(p);
  await choose(d, "Field type", kind);
  await fill(d, "Field label", name);
  return d;
}
async function blank(p, title) {
  await choose(p, "Template", "+ Blank template");
  await fill(p, "Template name", title);
}

test("duplicate Simple Recap into Friday Mystery, reorder, undo, enter custom rows and keep GM notes private", async (t) => {
  const p = await screen(t, 320);
  assert.equal(await button(p, "Designer").count(), 1);
  await choose(p, "Template", "Simple Recap");
  await click(p, "Designer");
  await click(p, "Duplicate template");
  await fill(p, "Template name", "Friday Mystery");
  await click(p, "Edit Players");
  const d = dialog(p);
  await fill(d, "Field label", "Investigators");
  await fill(d, "Add button text", "Add investigator");
  await save(p);
  await add(p, "Clues", "Custom list");
  await fill(d, "Column 1 label", "Clue");
  await click(d, "+ Add column");
  await fill(d, "Column 2 label", "Location");
  await fill(d, "Add button text", "Add clue");
  await d.getByText("Child entries", { exact: true }).click();
  await d.getByText("Message formatting", { exact: true }).click();
  await choose(d, "List format", "Bullets");
  await save(p);
  await add(p, "GM notes", "Paragraph");
  await label(d, "Private").check();
  await save(p);
  await click(p, "Move GM notes up");
  await click(p, "Undo");
  await click(p, "Use template");
  await fill(p, "Session title", "The Empty Ferry");
  await click(p, "+ Add investigator");
  await fill(p, "Name 1", "Ellis");
  await click(p, "+ Add clue");
  await fill(p, "Clue 1", "Brass key");
  await fill(p, "Location 1", "Pier 4");
  await click(p, "+ Add detail");
  await fill(p, "Detail 1.1", "Under the bench");
  await click(p, "+ Add clue");
  await fill(p, "Clue 2", "Torn ticket");
  await fill(p, "GM notes", "Hidden marker");
  await click(p, "Generate Summary");
  const post = (await copies(p)).at(-1);
  assert.match(post, /\*\*Clues\*\*\n- Brass key — Pier 4\n  • Under the bench\n- Torn ticket$/);
  assert.doesNotMatch(post, /Hidden marker|GM notes/);
  await exportExample(p, "Friday-Mystery");
  await fits(p);
  await choose(p, "Template", "Simple Recap");
  assert.equal(await button(p, "+ Add clue").count(), 0);
});
test("designer can build a salvage split and validate the zero divisor", async (t) => {
  const p = await screen(t);
  assert.equal(await button(p, "Designer").count(), 1);
  await blank(p, "Salvage");
  await add(p, "Crew", "Custom list");
  await fill(dialog(p), "Add button text", "Add crew");
  await save(p);
  for (const name of ["Recovered", "Expenses"]) {
    const d = await add(p, name, "Number");
    await save(p);
  }
  const d = await add(p, "Per person", "Calculation");
  await choose(d, "Source 1", "Recovered");
  await click(d, "+ Add step");
  await choose(d, "Operation 2", "Subtract");
  await choose(d, "Source 2", "Expenses");
  await click(d, "+ Add step");
  await choose(d, "Operation 3", "Divide by");
  await choose(d, "Source 3", "Crew");
  await choose(d, "Use 3", "Count entries");
  await fill(d, "Unit", "credits");
  await save(p);
  await click(p, "Try form");
  await fill(p, "Recovered", "100");
  await fill(p, "Expenses", "10");
  for (let n = 1; n <= 3; n++) {
    await click(p, "+ Add crew");
    await fill(p, "Name " + n, "Crew " + n);
  }
  await p.getByText("30 credits", { exact: true }).waitFor();
  await click(p, "Remove Crew 1");
  await p.getByText("45 credits", { exact: true }).waitFor();
  await click(p, "Use template");
  assert.equal(await label(p, "Name 1").count(), 0);
  await fill(p, "Recovered", "100");
  await fill(p, "Expenses", "10");
  await click(p, "Generate Summary");
  await p
    .getByText(/Crew cannot be zero/)
    .first()
    .waitFor();
  assert.equal((await copies(p)).length, 0);
  for (let n = 1; n <= 3; n++) {
    await click(p, "+ Add crew");
    await fill(p, "Name " + n, "Crew " + n);
  }
  await click(p, "Generate Summary");
  assert.match((await copies(p))[0], /Per person.*30/);
  await click(p, "Remove Crew 1");
  await p.getByText("45 credits", { exact: true }).waitFor();
  await exportExample(p, "Salvage");
});

test("shared choices, conditional visibility, deletion protection and cycle detection", async (t) => {
  const p = await screen(t);
  assert.equal(await button(p, "Designer").count(), 1);
  await blank(p, "Medals");
  const d = await add(p, "Medals", "Choice + quantity");
  await fill(d, "Choice 1", "Guild");
  await d.getByText("Choice settings").first().click();
  await fill(d, "Custom name prompt 1", "Guild name");
  await fill(d, "Emoji 1", ":guild:");
  await click(d, "+ Add choice");
  await fill(d, "Choice 2", "Merit");
  await save(p);
  await add(p, "Honor", "Dropdown");
  await choose(d, "Choice set", "Medals choices");
  await save(p);
  await add(p, "Sponsor", "Text");
  await d.getByText("Visibility rule", { exact: true }).click();
  await choose(d, "Show when", "Honor");
  await choose(d, "Condition", "Equals");
  await choose(d, "Comparison", "Guild");
  await save(p);
  await click(p, "Edit Honor");
  await d.getByText("Visibility rule", { exact: true }).click();
  await choose(d, "Show when", "Sponsor");
  await click(d, "Save");
  await d.getByText(/Circular/).waitFor();
  await click(d, "Cancel");
  await click(p, "Edit Honor");
  await click(d, "Remove field");
  await d.getByText(/used by Sponsor/).waitFor();
  await click(d, "Cancel");
  await click(p, "Use template");
  assert.equal(await label(p, "Sponsor").count(), 0);
  await choose(p, "Honor", "Guild");
  await fill(p, "Sponsor", "TBD");
  await choose(p, "Honor", "Merit");
  await click(p, "+ Add entry");
  await choose(p, "Medals 1", "Guild");
  await fill(p, "Guild name 1", "Artisan");
  await click(p, "Generate Summary");
  const post = (await copies(p))[0];
  assert.doesNotMatch(post, /TBD/);
  assert.match(post, /:guild: Artisan/);
});

test("custom message order and sample edits stay separate from session answers", async (t) => {
  const p = await screen(t, 390);
  assert.equal(await button(p, "Designer").count(), 1);
  await choose(p, "Template", "Simple Recap");
  await click(p, "Designer");
  await click(p, "Message layout");
  await click(p, "Customize order");
  await click(p, "Move Recap up");
  await click(p, "Move Recap up");
  await click(p, "+ Add block");
  await choose(dialog(p), "Block type", "Text");
  await fill(dialog(p), "Text", "Thank you");
  await save(p);
  await click(p, "Try form");
  await fill(p, "Recap", "Sample only");
  await click(p, "Message");
  await click(p, "Markdown");
  assert.deepEqual(await copies(p), []);
  const preview = await p.locator("pre").innerText();
  assert.ok(preview.startsWith("Sample only"));
  assert.ok(preview.endsWith("Thank you"));
  await click(p, "Use template");
  assert.equal(await label(p, "Recap").inputValue(), "");
  await fill(p, "Recap", "Real session");
  await click(p, "Generate Summary");
  assert.equal((await copies(p))[0], "Real session\n\nThank you");
});
