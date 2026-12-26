import { importGgs, verifyGlobetrotters } from "./globetrotters.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { screen, click, button, label, fill, copies, fits } from "./helpers.mjs";
import {
  makeField,
  makeTemplate,
  makeSection,
  blockSchema,
  operandSchema,
} from "../../src/core/model.ts";
import { shareTemplate } from "../../src/core/files.ts";
import v1 from "../v1.json" with { type: "json" };

test("older titles open as bold headings and can use italic with surrounding text", async (t) => {
  const p = await screen(t, 390);
  await importGgs(p);
  await click(p, "Designer");
  const d = p.getByRole("dialog");
  await click(p, "Edit Game name");
  await d.getByText("Message formatting", { exact: true }).click();
  assert.ok(await label(d, "Title").isChecked());
  assert.equal(await label(d, "Display as").inputValue(), "bold");
  await label(d, "Display as").selectOption("italic");
  await label(d, "Title").uncheck();
  assert.equal(await label(d, "Display as").inputValue(), "italic");
  await label(d, "Title").check();
  await fill(d, "Before text", "Game ");
  await fill(d, "After text", "!");
  await click(d, "Save");
  await p.locator(".post h3 em").first().waitFor();
  await fits(p);
  await click(p, "Save and use");
  await p.getByText("Saved on this device", { exact: true }).waitFor();
  await p.reload();
  await fill(p, "Game name", "Nightfall");
  await fill(p, "Event summary", "Done");
  await click(p, "Generate Summary");
  assert.equal((await copies(p)).at(-1), "# *Game Nightfall!*\n\nDone");
});

test("paragraph quotes appear in preview and survive saving and copying", async (t) => {
  const p = await screen(t, 390);
  await click(p, "Designer");
  await click(p, "Duplicate template");
  await fill(p, "Template name", "Quoted recap");
  await click(p, "Edit Recap");
  const d = p.getByRole("dialog");
  await d.getByText("Message formatting", { exact: true }).click();
  await label(d, "Display as").selectOption("quote");
  await click(d, "Save");
  await p.locator("blockquote").waitFor();
  await click(p, "Save and use");
  await p.getByText("Saved on this device", { exact: true }).waitFor();
  await p.reload();
  await fill(p, "Recap", "First\nSecond");
  await click(p, "Generate Summary");
  assert.equal((await copies(p)).at(-1), "> First\n> Second");
});

test("Designer opens a formatted sample, keeps literal user content safe, and offers the exact Markdown", async (t) => {
  const p = await screen(t, 390);
  await importGgs(p);
  await click(p, "Designer");
  await click(p, "Try form");
  await verifyGlobetrotters(p, true);
  await click(p, "Message");
  assert.equal(await button(p, "Preview").count(), 1);
  const sample = p.getByRole("region", { name: "Message preview" });
  assert.equal(await sample.getByRole("heading", { name: "The Sunken Archive" }).count(), 1);
  assert.match(await sample.innerText(), /Liora/);
  assert.equal(await sample.locator("em").first().textContent(), "Liora");
  assert.match(await sample.locator("code").textContent(), /total 220 XP/);
  assert.equal(await sample.locator('[title="https://example.org/map"]').textContent(), "Map");
  await click(p, "Markdown");
  assert.equal(await p.locator("pre").innerText(), v1.full);
  await click(p, "Try form");
  await fill(p, "Event summary", "<img src=x onerror=alert(1)> *literal* **bold**");
  await click(p, "Message");
  await click(p, "Preview");
  assert.match(await sample.innerText(), /<img src=x onerror=alert\(1\)> \*literal\* \*\*bold\*\*/);
  assert.equal(await sample.locator("img,script,iframe").count(), 0);
  await click(p, "Plain text");
  assert.doesNotMatch(await p.locator("pre").innerText(), /```diff|<@/);
  await fits(p);
  assert.deepEqual(await copies(p), []);
});

test("private notes, derived amounts and conditions cannot be selected, previewed, copied or imported as public fields", async (t) => {
  const p = await screen(t, 320);
  const marker = "GM-PIN-994732";
  const fields = [
    makeField("text", "Status", { id: "status", example: "Example", style: "body" }),
    makeField("paragraph", "GM notes", { id: "secret", private: true }),
    makeField("number", "Hidden credits", { id: "cash", private: true }),
    makeField("formula", "Secret amount", {
      id: "total",
      private: true,
      terms: [operandSchema.parse({ source: "cash" })],
    }),
    makeField("text", "Hidden if empty", {
      id: "behind",
      private: true,
      rule: { source: "secret", op: "filled", target: "" },
    }),
  ];
  const data = shareTemplate(makeTemplate("Private game", [makeSection("Visit", fields)]));
  const chooseFile = async (file) => {
    await click(p, "Files");
    await p.locator("input[type=file]").setInputFiles({
      name: "case.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(file)),
    });
  };
  await chooseFile(data);
  await click(p, "Import copy");
  await click(p, "Designer");
  await click(p, "Try form");
  await fill(p, "GM notes", marker);
  await fill(p, "Hidden credits", "994732");
  await fill(p, "Hidden if empty", marker);
  await fill(p, "Status", "Example");
  await click(p, "Message");
  await click(p, "Markdown");
  assert.equal(await p.locator("pre").innerText(), "Example");
  await click(p, "Message layout");
  await click(p, "+ Add block");
  const d = p.getByRole("dialog");
  await label(d, "Block type").selectOption({ label: "Field" });
  assert.deepEqual(await d.getByLabel("Insert field").locator("option").allTextContents(), [
    "Choose…",
    "Status",
  ]);
  await click(d, "Cancel");
  await click(p, "Form");
  await click(p, "Edit Status");
  await d.getByText("Visibility rule").click();
  assert.deepEqual(await label(d, "Show when").locator("option").allTextContents(), [
    "Always visible",
  ]);
  await label(d, "Field type").selectOption({ label: "Calculation" });
  assert.deepEqual(await label(d, "Source 1").locator("option").allTextContents(), ["Constant"]);
  await click(d, "Cancel");
  assert.deepEqual(await copies(p), []);
  await click(p, "Edit GM notes");
  await label(d, "Private").uncheck();
  await click(d, "Save");
  assert.doesNotMatch(await p.locator("pre").innerText(), /GM-PIN-994732/);
  await click(p, "Undo");
  await click(p, "Session");
  await fill(p, "Status", "Public");
  await fill(p, "GM notes", marker);
  await fill(p, "Hidden credits", "994732");
  await fill(p, "Hidden if empty", marker);
  for (const format of ["discord", "plain"]) {
    await label(p, "Output").selectOption(format);
    await click(p, "Generate Summary");
    assert.equal(await p.locator("pre").innerText(), "Public");
    await click(p, "Copy summary");
  }
  const expected = Array(4).fill("Public");
  assert.deepEqual(await copies(p), expected);
  await click(p, "Files");
  await click(p, "Share template");
  await d.locator("summary").click();
  assert.doesNotMatch(await d.locator("pre").innerText(), /GM-PIN-994732|994732/);
  await click(d, "Back");
  await click(d, "Export session");
  await d.getByText(/private notes and player IDs/).waitFor();
  await d.locator("summary").click();
  assert.match(await d.locator("pre").innerText(), /GM-PIN-994732/);
  await click(d, "Close");
  for (const breakPrivacy of [
    (a) => (a.layout = [blockSchema.parse({ kind: "field", source: "secret" })]),
    (a) => (a.sections[0].fields[3].private = false),
    (a) => (a.sections[0].fields[0].rule = { source: "total", op: "filled", target: "" }),
    (a) =>
      a.sections[0].fields.push(makeField("formula", "Leak", { terms: [{ source: "total" }] })),
  ]) {
    const bad = structuredClone(data);
    breakPrivacy(bad.template);
    await chooseFile(bad);
    await d.getByRole("alert").waitFor();
    assert.match(await d.getByRole("alert").innerText(), /private/i);
    assert.equal(await button(d, "Import copy").count(), 0);
    await click(d, "Close");
  }
  assert.equal(await label(p, "GM notes").inputValue(), marker);
  assert.deepEqual(await copies(p), expected);
});
