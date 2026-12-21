import { test } from "node:test";
import assert from "node:assert/strict";
import { click, screen, label, fill, button, fits } from "./helpers.mjs";
import { verifyGlobetrotters } from "./globetrotters.mjs";

test("rebuild Globetrotters from a blank template using only author controls and match V1", async (t) => {
  const p = await screen(t);
  const d = p.getByRole("dialog");
  const select = (name, text) => label(d, name).selectOption({ label: text });
  const input = (name, value) => fill(d, name, value);
  const check = (name) => label(d, name).check();
  const settings = (name) => d.locator("summary").filter({ hasText: name }).click();
  const save = async () => {
    await click(d, "Save");
    await d.waitFor({ state: "hidden" });
  };
  async function add(kind, name) {
    await button(p, "+ Add field").last().click();
    await select("Field type", kind);
    await input("Field label", name);
  }
  const format = async (style, emoji) => {
    await settings("Message formatting");
    if (style) await select("Display as", style);
    if (emoji) await input("Heading emoji", emoji);
  };
  await label(p, "Template").selectOption({ label: "+ Blank template" });
  await fill(p, "Template name", "Expedition log");
  await add("Text", "Game name");
  await check("Offer to reuse for a new session");
  await input("Placeholder", "Game Summary");
  await format("Bold");
  await check("Title");
  await input("Fallback text", "Game Summary");
  await save();
  await add("Players", "Players");
  await save();
  await add("Checkbox", "Queue reminder");
  await check("Start collapsed");
  await input("Reminder text", "Reset your queue position if you haven't yet!");
  await format("Bold");
  await save();
  await add("Paragraph", "Event summary");
  await check("Required");
  await format("Value only");
  await save();
  await click(p, "+ Add section");
  await input("Section name", "Rewards");
  await save();
  await add("Custom list", "Favor");
  await check("Start collapsed");
  await check("Single record");
  await input("Column 1 label", "Favor level / type");
  await label(d, "Require column 1").uncheck();
  await click(d, "+ Add column");
  await input("Column 2 label", "NPC faction");
  await input("Between columns", " for ");
  await check("Emphasize first column with heading emoji");
  await input("Fallback for empty first column", "Favor");
  await format("Value only", "🎭");
  await save();
  await add("Choice + quantity", "Ribbons");
  await input("Set name", "Ribbons");
  await input("Add button text", "Add ribbon");
  let n = 0;
  for (const [group, list] of Object.entries({
    Quest: "Combat Social Deception Stealth Transport Research Duel Exploration",
    Planar: "Air Wood Water Metal Earth Fire Draconic Vitality Void Outsider",
    Guild: "Guild",
    Event: "Spring Summer Autumn Winter",
  })) {
    for (const name of list.split(" ")) {
      if (n) await click(d, "+ Add choice");
      n++;
      await input("Choice " + n, name);
      const settings = d
        .locator("summary")
        .filter({ hasText: "Choice settings" })
        .nth(n - 1);
      await settings.click();
      await input("Group " + n, group);
      await input("Emoji " + n, ":ribbon_" + name.toLowerCase() + ":");
      if (group === "Guild") await input("Custom name prompt " + n, "Guild name");
      await settings.click();
    }
  }
  assert.equal(n, 23);
  await format(null, "🎀");
  await save();
  await add("Calculated List", "XP");
  await input("Add button text", "Add encounter");
  await input("Name label", "Encounter");
  await input("Value label", "XP");
  await input("Unit", "XP");
  await check("Discord diff formatting");
  await format(null, "⭐");
  await save();
  await add("Linked List", "Loot");
  await input("Add button text", "Add loot item");
  await check("Include statement");
  await input("Statement label", "Loot statement");
  await input("Statement placeholder", "One selection and 10 GP each");
  await format(null, "💰");
  await save();
  await click(p, "Message layout");
  await label(p, "No blank line before Players").check();
  await label(p, "No blank line before Queue reminder").check();
  await fits(p);
  await click(p, "Use template");
  await verifyGlobetrotters(p);
  assert.equal(await label(p, "Ribbons 1").locator("optgroup").count(), 4);
});
