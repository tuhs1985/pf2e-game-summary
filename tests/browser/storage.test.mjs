import { test } from "node:test";
import assert from "node:assert/strict";
import { click, screen, label, fill, fits, button } from "./helpers.mjs";
import { readFile } from "node:fs/promises";

const saved = async (p) => p.getByText("Saved on this device", { exact: true }).waitFor();
test("reloading resumes a draft and earlier revisions remain usable", async (t) => {
  const p = await screen(t);
  assert.equal(await button(p, "Files").count(), 1);
  await click(p, "Designer");
  await fill(p, "Template name", "Home game");
  await click(p, "Use template");
  await fill(p, "Game name", "First night");
  await fill(p, "Event summary", "The beginning");
  await saved(p);
  await p.reload();
  await saved(p);
  assert.equal(await label(p, "Event summary").inputValue(), "The beginning");
  await click(p, "Designer");
  await click(p, "Edit Event summary");
  await fill(p, "Field label", "Highlights");
  await click(p, "Save");
  await click(p, "Use template");
  assert.equal(await label(p, "Highlights").inputValue(), "");
  await click(p, "Drafts");
  await click(p, "Resume First night");
  assert.equal(await label(p, "Event summary").inputValue(), "The beginning");
  await saved(p);
  await p.reload();
  await label(p, "Event summary").waitFor();
  assert.equal(await label(p, "Event summary").inputValue(), "The beginning");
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
  await fill(desktop, "Event summary", "Desktop secret");
  const template = await file(desktop, "Share template");
  assert.doesNotMatch(template.buffer.toString(), /Desktop secret|1234567890123456789/);
  const phone = await screen(t, 320, { storage: false });
  await phone
    .getByText(/Storage unavailable/)
    .first()
    .waitFor();
  await load(phone, template);
  await fits(phone);
  assert.equal(await label(phone, "Event summary").inputValue(), "");
  await fill(phone, "Event summary", "On the road");
  const session = await file(phone, "Export session");
  await load(desktop, session);
  assert.equal(await label(desktop, "Event summary").inputValue(), "On the road");
  await click(desktop, "Files");
  await desktop
    .locator("input[type=file]")
    .setInputFiles({ ...session, buffer: Buffer.from("{}") });
  await desktop.getByRole("alert").first().waitFor();
  await click(desktop, "Close");
  assert.equal(await label(desktop, "Event summary").inputValue(), "On the road");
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
  await fill(p, "Game name", "Early");
  await saved(p);
  const stale = await p.context().newPage();
  stale.setDefaultTimeout(4000);
  await stale.goto(p.url());
  await saved(stale);
  await fill(p, "Game name", "Latest revision");
  await saved(p);
  await fill(stale, "Game name", "Stale tab");
  await stale.getByText(/Another tab has saved/).waitFor();
  const backup = await file(stale, "Export session");
  assert.ok(backup.buffer.toString().includes("Stale tab"));
  await p.reload();
  await saved(p);
  assert.equal(await label(p, "Game name").inputValue(), "Latest revision");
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
  await click(p, "Use template");
  const fresh = await file(p, "Export session");
  assert.equal(JSON.parse(fresh.buffer.toString()).session.template.revision, 1);
});

test("a long pasted name and a duplicated maximum length title remain restorable", async (t) => {
  const p = await screen(t, 390);
  await click(p, "Designer");
  await fill(p, "Template name", "a".repeat(180));
  await click(p, "Duplicate template");
  assert.ok((await label(p, "Template name").inputValue()).length <= 180);
  await click(p, "Use template");
  await click(p, "+ Add player");
  await fill(p, "Name 1", "M".repeat(2100));
  await fill(p, "Discord user ID 1", "1234567890123456789");
  await saved(p);
  await p.reload();
  await saved(p);
  assert.ok((await label(p, "Name 1").inputValue()).startsWith("MMM"));
});
