import { importGgs } from "./globetrotters.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { click, screen, label, fill, fits, button } from "./helpers.mjs";
import { readFile } from "node:fs/promises";
import ggs from "../../docs/examples/GGS.template.json" with { type: "json" };
import { makeDraft } from "../../src/core/model.ts";

const saved = async (p) => p.getByText("Saved on this device", { exact: true }).waitFor();
test("deleting a custom template keeps filled-in drafts and protects Simple Recap", async (t) => {
  const p = await screen(t, 360);
  const link = p.getByRole("link", { name: "View on GitHub / Report Issues" });
  assert.equal(await link.getAttribute("href"), "https://github.com/tuhs1985/pf2e-game-summary");
  assert.equal(await link.getAttribute("target"), "_blank");
  const del = button(p, "Delete template");
  await click(p, "Designer");
  assert.equal(await del.count(), 0);
  await click(p, "Session");
  await importGgs(p);
  await fill(p, "Game name", "Lost city");
  await fill(p, "Event summary", "We found it.");
  await click(p, "Designer");
  await fits(p);
  p.once("dialog", (d) => d.dismiss());
  await del.click();
  assert.equal(await del.count(), 1);
  p.once("dialog", (d) => d.accept());
  await del.click();
  await label(p, "Recap").waitFor();
  await saved(p);
  await p.reload();
  await saved(p);
  assert.deepEqual(await label(p, "Template").locator("option").allTextContents(), [
    "Simple Recap",
    "+ Blank template",
  ]);
  await click(p, "Drafts");
  await click(p, "Resume Lost city");
  assert.equal(await label(p, "Event summary").inputValue(), "We found it.");
  await click(p, "Designer");
  assert.equal(await del.count(), 0);
});
test("a retired starter can still be resumed from Drafts without becoming built-in again", async (t) => {
  const p = await screen(t, 390);
  const prior = makeDraft(ggs.template);
  prior.answers.game.text = "Old campaign";
  prior.answers.event.text = "An earlier adventure";
  const empty = makeDraft(ggs.template);
  await p.evaluate(
    (library) =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open("game-summary-v2", 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const transaction = db.transaction("workspace", "readwrite");
          transaction.objectStore("workspace").put({ library, counter: 1 }, "library");
          transaction.oncomplete = () => {
            db.close();
            resolve();
          };
          transaction.onabort = () => reject(transaction.error);
        };
      }),
    { templates: [], drafts: [empty, prior], current: empty.id },
  );
  await p.reload();
  await label(p, "Recap").waitFor();
  await click(p, "Drafts");
  await click(p, "Resume Old campaign");
  assert.equal(await label(p, "Event summary").inputValue(), "An earlier adventure");
  const menu = label(p, "Template");
  assert.match(await menu.locator("option:checked").innerText(), /saved draft/);
  await saved(p);
  await p.reload();
  await label(p, "Event summary").waitFor();
  assert.equal(await label(p, "Game name").inputValue(), "Old campaign");
  await menu.selectOption({ label: "Simple Recap" });
  assert.deepEqual(await menu.locator("option").allTextContents(), [
    "Simple Recap",
    "+ Blank template",
  ]);
});
test("reloading resumes a draft and earlier revisions remain usable", async (t) => {
  const p = await screen(t);
  assert.equal(await button(p, "Files").count(), 1);
  await click(p, "Designer");
  await fill(p, "Template name", "Home game");
  await click(p, "Save and use");
  await fill(p, "Session title", "First night");
  await fill(p, "Recap", "The beginning");
  await saved(p);
  await p.reload();
  await saved(p);
  assert.equal(await label(p, "Recap").inputValue(), "The beginning");
  await click(p, "Designer");
  await click(p, "Edit Recap");
  await fill(p, "Field label", "Highlights");
  await click(p, "Save");
  await click(p, "Save and use");
  assert.equal(await label(p, "Highlights").inputValue(), "");
  await click(p, "Drafts");
  await click(p, "Resume First night");
  assert.equal(await label(p, "Recap").inputValue(), "The beginning");
  await saved(p);
  await p.reload();
  await label(p, "Recap").waitFor();
  assert.equal(await label(p, "Recap").inputValue(), "The beginning");
});
async function file(p, kind) {
  await click(p, "Files");
  await click(p, kind);
  const pending = p.waitForEvent("download");
  await click(p, "Download file");
  const download = await pending;
  return {
    name: download.suggestedFilename(),
    mimeType: "application/json",
    buffer: await readFile(await download.path()),
  };
}
async function load(p, payload) {
  await click(p, "Files");
  const pending = p.waitForEvent("filechooser");
  await click(p, "Import template or session");
  await (await pending).setFiles(payload);
  await click(p, "Import copy");
}
test("desktop template to phone and private session back, even with device storage denied", async (t) => {
  const desktop = await screen(t);
  assert.equal(await button(desktop, "Files").count(), 1);
  await fill(desktop, "Recap", "Desktop secret");
  const template = await file(desktop, "Share template");
  assert.doesNotMatch(template.buffer.toString(), /Desktop secret|1234567890123456789/);
  const phone = await screen(t, 320, { storage: false });
  await phone
    .getByText(/Storage unavailable/)
    .first()
    .waitFor();
  await load(phone, template);
  await fits(phone);
  assert.equal(await label(phone, "Recap").inputValue(), "");
  await fill(phone, "Recap", "On the road");
  const session = await file(phone, "Export session");
  await load(desktop, session);
  assert.equal(await label(desktop, "Recap").inputValue(), "On the road");
  await click(desktop, "Files");
  await desktop
    .locator("input[type=file]")
    .setInputFiles({ ...session, buffer: Buffer.from("{}") });
  await desktop.getByRole("alert").first().waitFor();
  await click(desktop, "Close");
  assert.equal(await label(desktop, "Recap").inputValue(), "On the road");
});

async function example(name) {
  const filename = name + ".template.json";
  return {
    name: filename,
    mimeType: "application/json",
    buffer: await readFile(new URL("../../docs/examples/" + filename, import.meta.url)),
  };
}

test("Friday Mystery can travel from desktop to a touch profile and back with private notes intact", async (t) => {
  const pc = await screen(t);
  await load(pc, await example("Friday-Mystery"));
  await fill(pc, "GM notes", "Do not send the desktop notes.");
  await fill(pc, "Session title", "Desktop draft");
  const shared = await file(pc, "Share template");
  assert.doesNotMatch(shared.buffer.toString(), /desktop notes|Desktop draft/);
  const phone = await screen(t, 390);
  await load(phone, shared);
  assert.equal(await label(phone, "GM notes").inputValue(), "");
  await fill(phone, "Session title", "The Empty Ferry");
  await click(phone, "+ Add investigator");
  await fill(phone, "Name 1", "Ellis");
  await click(phone, "+ Add clue");
  await fill(phone, "Clue 1", "Brass key");
  await fill(phone, "Location 1", "Pier 4");
  await click(phone, "+ Add clue");
  await fill(phone, "Clue 2", "Torn ticket");
  await fill(phone, "GM notes", "Private surprise");
  await saved(phone);
  await phone.reload();
  await saved(phone);
  assert.equal(await label(phone, "Clue 2").inputValue(), "Torn ticket");
  await phone.context().setOffline(true);
  await click(phone, "Generate Summary");
  const post = await phone.locator("pre").innerText();
  assert.match(post, /Brass key — Pier 4\n- Torn ticket$/);
  assert.doesNotMatch(post, /Private surprise/);
  const complete = await file(phone, "Export session");
  assert.match(complete.buffer.toString(), /Private surprise/);
  await load(pc, complete);
  assert.equal(await label(pc, "GM notes").inputValue(), "Private surprise");
  await click(pc, "Generate Summary");
  assert.equal(await pc.locator("pre").innerText(), post);
  await click(pc, "Drafts");
  await click(pc, "Resume Desktop draft");
  assert.equal(await label(pc, "GM notes").inputValue(), "Do not send the desktop notes.");
});

test("importing the downloadable Salvage template produces a working split", async (t) => {
  const p = await screen(t, 320);
  await load(p, await example("Salvage"));
  await fill(p, "Recovered", "100");
  await fill(p, "Expenses", "10");
  for (let i = 1; i <= 3; i++) {
    await click(p, "+ Add crew");
    await fill(p, "Name " + i, "Surveyor " + i);
  }
  await click(p, "Generate Summary");
  assert.match(await p.locator("pre").innerText(), /30 credits/);
  await fits(p);
});

test("a stale tab cannot overwrite newer work and can still export its own copy", async (t) => {
  const p = await screen(t);
  await fill(p, "Session title", "Early");
  await saved(p);
  const stale = await p.context().newPage();
  stale.setDefaultTimeout(4000);
  await stale.goto(p.url());
  await saved(stale);
  await fill(p, "Session title", "Latest revision");
  await saved(p);
  await fill(stale, "Session title", "Stale tab");
  await stale.getByText(/Another tab has saved/).waitFor();
  const backup = await file(stale, "Export session");
  assert.ok(backup.buffer.toString().includes("Stale tab"));
  await p.reload();
  await saved(p);
  assert.equal(await label(p, "Session title").inputValue(), "Latest revision");
});

test("Files never shares the previous template while a different definition is unsaved", async (t) => {
  const p = await screen(t, 320);
  await label(p, "Template").selectOption({ label: "+ Blank template" });
  await fill(p, "Template name", "My own setting");
  await click(p, "Files");
  assert.equal(await button(p, "Share template").isEnabled(), false);
  await p
    .getByRole("dialog")
    .getByText(/Save.*template.*before sharing/i)
    .waitFor();
  await click(p, "Close");
  await click(p, "+ Add field");
  await fill(p, "Field label", "Scene");
  await click(p, "Save");
  await click(p, "Save template");
  assert.equal(await button(p, "Save template").isDisabled(), true);
  assert.equal(await button(p, "Undo").isDisabled(), true);
  const exported = await file(p, "Share template");
  assert.match(exported.buffer.toString(), /My own setting/);
  assert.doesNotMatch(exported.buffer.toString(), /Globetrotters/);
  await click(p, "Save and use");
  const fresh = await file(p, "Export session");
  assert.equal(JSON.parse(fresh.buffer.toString()).session.template.revision, 1);
});

test("a long pasted name and a duplicated maximum length title remain restorable", async (t) => {
  const p = await screen(t, 390);
  await importGgs(p);
  await click(p, "Designer");
  await fill(p, "Template name", "a".repeat(180));
  await click(p, "Duplicate template");
  assert.ok((await label(p, "Template name").inputValue()).length <= 180);
  await click(p, "Save and use");
  await click(p, "+ Add player");
  await fill(p, "Name 1", "M".repeat(2100));
  await fill(p, "Discord user ID 1", "1234567890123456789");
  await saved(p);
  await p.reload();
  await saved(p);
  assert.ok((await label(p, "Name 1").inputValue()).startsWith("MMM"));
});
