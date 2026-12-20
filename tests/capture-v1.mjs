/** Optional baseline capture. Pass the released HTML path. Produces JSON on stdout. */
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge" });
try {
  const page = await browser.newPage();
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {} } }),
  );
  page.setDefaultTimeout(3000);
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  const fill = (id, s) => page.fill("#" + id, s);
  const click = (name) => page.getByRole("button", { name, exact: true }).first().click();
  const output = async () => {
    await click("Generate Summary");
    return page.locator("pre").textContent();
  };
  await fill("gameName", "The Sunken Archive");
  await fill("eventSummary", "We recovered the missing chart.\nThe tide turned.");
  await click("Remove");
  await click("Remove");
  const minimal = await output();
  await click("+ Add player");
  await fill("p-m-0", "<@1234567890123456789>");
  await fill("p-n-0", "Liora");
  await page.locator("summary").first().click();
  await page.check("#reminder");
  await page.locator("summary").last().click();
  await fill("favorLevel", "Minor favor");
  await fill("favorFaction", "Pathfinder Society");
  await click("+ Add ribbon");
  await page.selectOption("#rb-e-0", ":ribbon_exploration:");
  await fill("rb-q-0", "2");
  await click("+ Add ribbon");
  await page.selectOption("#rb-e-1", ":ribbon_guild:");
  await fill("rb-l-1", "Artisan");
  await click("+ Add XP entry");
  await fill("xp-d-0", "Goblin ambush");
  await fill("xp-x-0", "80");
  await click("+ Add bonus");
  await fill("xp-b-d-0-0", "Creative solution");
  await fill("xp-b-x-0-0", "20");
  await click("+ Add XP entry");
  await fill("xp-d-1", "Dragon encounter");
  await fill("xp-x-1", "120");
  await fill("lootStatement", "One selection and 10 GP each");
  await click("+ Add loot item");
  await fill("loot-n-0", "Map");
  await fill("loot-u-0", "https://example.org/map");
  console.log(JSON.stringify({ minimal, full: await output() }, null, 2));
} finally {
  await browser.close();
}
