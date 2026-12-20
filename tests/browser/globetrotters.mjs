import assert from "node:assert/strict";
import { button, click, label, fill, copies, fits } from "./helpers.mjs";
import v1 from "../v1.json" with { type: "json" };

export async function importGgs(p) {
  await click(p, "Files");
  const event = p.waitForEvent("filechooser");
  await click(p, "Import template or session");
  await (await event).setFiles("docs/examples/GGS.template.json");
  await click(p, "Import copy");
  await label(p, "Game name").waitFor();
  assert.equal(
    await label(p, "Template").locator("option:checked").innerText(),
    "Golarion Globetrotters Society",
  );
}

export async function verifyGlobetrotters(p, preview = false) {
  await fill(p, "Game name", "The Sunken Archive");
  await fill(p, "Event summary", "We recovered the missing chart.\nThe tide turned.");
  if (!preview) {
    await click(p, "Generate Summary");
    assert.deepEqual(await copies(p), [v1.minimal]);
  }
  await click(p, "+ Add player");
  await p.locator('input[aria-label="Name 1"]:focus').waitFor();
  assert.equal(await label(p, "Name 1").evaluate((el) => el === document.activeElement), true);
  await fill(p, "Name 1", "Liora");
  await fill(p, "Discord user ID 1", "1234567890123456789");
  await p.locator("summary").filter({ hasText: "Queue reminder" }).click();
  await p.getByRole("checkbox", { name: /Reset your queue/ }).check();
  await p.locator("summary").filter({ hasText: "Favor" }).click();
  await fill(p, "Favor level / type", "Minor favor");
  await fill(p, "NPC faction", "Pathfinder Society");
  await click(p, "+ Add ribbon");
  await label(p, "Ribbons 1").selectOption({ label: "Exploration" });
  await fill(p, "Ribbons quantity 1", "2");
  await click(p, "+ Add ribbon");
  await label(p, "Ribbons 2").selectOption({ label: "Guild" });
  await fill(p, "Guild name 2", "Artisan");
  await click(p, "+ Add encounter");
  await fill(p, "Encounter 1", "Goblin ambush");
  await fill(p, "XP 1", "80");
  await click(p, "+ Add bonus");
  await fill(p, "Bonus 1.1", "Creative solution");
  await fill(p, "Bonus XP 1.1", "20");
  await click(p, "+ Add encounter");
  await fill(p, "Encounter 2", "Dragon encounter");
  await fill(p, "XP 2", "120");
  await p.getByText("220 XP", { exact: true }).waitFor();
  await fill(p, "Loot statement", "One selection and 10 GP each");
  await click(p, "+ Add loot item");
  await fill(p, "Item name 1", "Map");
  await fill(p, "Item URL 1", "https://example.org/map");
  await fits(p);
  if (preview) return;
  assert.equal(await button(p, "Copy summary").count(), 0);
  await click(p, "Generate Summary");
  assert.equal((await copies(p)).at(-1), v1.full);
}
