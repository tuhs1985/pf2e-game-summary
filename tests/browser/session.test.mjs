import { test } from "node:test";
import assert from "node:assert/strict";
import { button, click, screen, label, fill, copies, fits } from "./helpers.mjs";
import { importGgs, verifyGlobetrotters } from "./globetrotters.mjs";

test("Discord counts the exact formatted post and warns only over 2,000 without truncation", async (t) => {
  const p = await screen(t, 320);
  const count = label(p, "Discord character count");
  const recap = "a".repeat(1998) + "*";
  await fill(p, "Recap", recap);
  assert.match(await count.textContent(), /2,000 \/ 2,000/);
  assert.equal(await p.getByRole("alert").count(), 0);
  await fill(p, "Recap", recap + "x");
  assert.match(await count.textContent(), /2,001 \/ 2,000 characters · 1 over/);
  assert.equal(await p.locator("pre").count(), 0);
  assert.deepEqual(await copies(p), []);
  await click(p, "Generate Summary");
  const post = (await copies(p))[0];
  assert.equal(post.length, 2001);
  assert.equal(await p.locator("pre").textContent(), post);
  assert.match(await count.textContent(), /1 over/);
  await fits(p);
  await fill(p, "Recap", "Short");
  assert.equal(await p.getByRole("alert").count(), 0);
  await label(p, "Output").selectOption("plain");
  assert.equal(await count.count(), 0);
});

test("first launch offers Simple Recap and blank only, then remembers an explicit import", async (t) => {
  const p = await screen(t, 390);
  const select = label(p, "Template");
  assert.equal(await select.inputValue(), "simple");
  assert.deepEqual(await select.locator("option").allTextContents(), [
    "Simple Recap",
    "+ Blank template",
  ]);
  await label(p, "Recap").waitFor();
  await importGgs(p);
  await p.getByText("Saved on this device", { exact: true }).waitFor();
  await p.reload();
  await label(p, "Event summary").waitFor();
  assert.equal(
    await select.locator("option:checked").innerText(),
    "Golarion Globetrotters Society",
  );
});
test("imported GGS session, compact lists and copied Globetrotters post match V1", async (t) => {
  const p = await screen(t, 390);
  await importGgs(p);
  assert.equal(await button(p, "Session").count(), 1);
  assert.equal(await p.locator("details[open]").count(), 0);
  assert.equal(await label(p, "Game name").inputValue(), "");
  assert.equal(await p.locator("pre").count(), 0);
  await verifyGlobetrotters(p);
  await click(p, "Copy summary");
  assert.equal((await copies(p)).length, 3);
  await click(p, "Remove XP 1");
  await p.getByText("120 XP", { exact: true }).waitFor();
  await click(p, "Remove Players 1");
  await click(p, "Remove Loot 1");
  await click(p, "Generate Summary");
  assert.doesNotMatch((await copies(p)).at(-1), /Liora|Creative solution|example.org/);
  assert.match((await copies(p)).at(-1), /One selection/);
});
test("validation focuses the first incomplete row, preserves other data, and keeps a denied copy selectable", async (t) => {
  const p = await screen(t, 320, { denied: true });
  await importGgs(p);
  assert.equal(await button(p, "Session").count(), 1);
  await click(p, "+ Add player");
  await fill(p, "Name 1", "Noor");
  await click(p, "+ Add encounter");
  await click(p, "Generate Summary");
  await p.locator('input[aria-label="Discord user ID 1"]:focus').waitFor();
  assert.ok(await label(p, "Discord user ID 1").evaluate((el) => document.activeElement === el));
  assert.equal(await label(p, "Discord user ID 1").getAttribute("aria-invalid"), "true");
  assert.match(
    await label(p, "Discord user ID 1").evaluate(
      (el) => document.getElementById(el.getAttribute("aria-describedby"))?.innerText,
    ),
    /Copy User ID/,
  );
  assert.equal(await label(p, "Event summary").getAttribute("aria-required"), "true");
  await fill(p, "Discord user ID 1", "1234567890123456789");
  assert.equal(await label(p, "Discord user ID 1").getAttribute("aria-invalid"), null);
  await fill(p, "Event summary", "Safe post");
  await click(p, "Generate Summary");
  await p.getByText(/copy manually/i).waitFor();
  assert.match(await p.locator("pre").innerText(), /Noor/);
  assert.deepEqual(await copies(p), []);
  await fits(p);
});

test("new session offers opt-in reuse, retains old revisions, and moves focus into an invalid collapsed row", async (t) => {
  const p = await screen(t);
  await importGgs(p);
  assert.equal(await button(p, "New session").count(), 1);
  await fill(p, "Game name", "Campaign");
  await fill(p, "Event summary", "First visit");
  await click(p, "+ Add player");
  await fill(p, "Name 1", "Hale");
  await fill(p, "Discord user ID 1", "1234567890123456789");
  await click(p, "New session");
  const d = p.getByRole("dialog");
  await label(d, "Reuse roster").check();
  await click(d, "Start session");
  assert.equal(await label(p, "Name 1").inputValue(), "Hale");
  assert.equal(await label(p, "Game name").inputValue(), "");
  assert.equal(await label(p, "Event summary").inputValue(), "");
  await click(p, "Drafts");
  await click(d, "Resume Campaign");
  assert.equal(await label(p, "Event summary").inputValue(), "First visit");
  await click(p, "Designer");
  await click(p, "Edit Players");
  await label(d, "Start collapsed").check();
  await click(d, "Save");
  await click(p, "Use template");
  await fill(p, "Event summary", "Second");
  const summary = p.locator("summary").filter({ hasText: "Players" });
  await summary.click();
  await click(p, "+ Add player");
  await fill(p, "Name 1", "New");
  await summary.click();
  await click(p, "Generate Summary");
  await p.locator('input[aria-label="Discord user ID 1"]:focus').waitFor();
  assert.equal((await copies(p)).length, 0);
});
