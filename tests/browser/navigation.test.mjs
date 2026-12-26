import { importGgs } from "./globetrotters.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { screen, click, button, fill, fits, label, copies } from "./helpers.mjs";

const capture = async (p, name) => {
  if (process.env.QA_SCREENSHOTS)
    await p.screenshot({ path: "dist-single/qa/" + name + ".png", fullPage: true });
};
const focused = (el) => el.evaluate((node) => node === document.activeElement);
const dialog = (p) => p.getByRole("dialog");
async function fitsDialog(p) {
  await fits(p);
  assert.ok(
    await dialog(p).evaluate((d) => d.scrollWidth <= d.clientWidth),
    "Dialog wider than viewport",
  );
}
for (const width of [320, 390, 1120])
  test("both modes, edit dialogs, scroll and zoom at " + width, async (t) => {
    const p = await screen(t, width);
    await importGgs(p);
    await fill(p, "Event summary", "Opening scene");
    const guide = p.getByRole("link", { name: "Read the full guide on GitHub" });
    assert.equal(await button(p, "Show Instructions").getAttribute("aria-expanded"), "false");
    await click(p, "Show Instructions");
    assert.equal(await button(p, "Hide Instructions").getAttribute("aria-expanded"), "true");
    assert.equal(
      await guide.getAttribute("href"),
      "https://github.com/tuhs1985/pf2e-game-summary/blob/main/docs/v2-guide.md",
    );
    assert.equal(await guide.getAttribute("target"), "_blank");
    await fits(p);
    await click(p, "Hide Instructions");
    assert.equal(await guide.isVisible(), false);
    assert.equal(await label(p, "Event summary").inputValue(), "Opening scene");
    const activate = async (name) =>
      width < 500 ? button(p, name).tap() : button(p, name).press("Enter");
    await capture(p, "session-" + width);
    await activate("+ Add player");
    await fill(p, "Name 1", "Rosario");
    await fill(p, "Discord user ID 1", "1234567890123456789");
    await fill(p, "Event summary", "Stays in the draft");
    await activate("+ Add encounter");
    await fill(p, "Encounter 1", "Bridge");
    await fill(p, "XP 1", "80");
    await activate("+ Add bonus");
    await fill(p, "Bonus 1.1", "Scouting");
    await fill(p, "Bonus XP 1.1", "20");
    await activate("+ Add ribbon");
    await label(p, "Ribbons 1").selectOption({ label: "Guild" });
    await fill(p, "Guild name 1", "Artisan");
    await activate("+ Add loot item");
    await fill(p, "Item name 1", "Cloak");
    await fill(p, "Item URL 1", "https://example.org/cloak");
    await activate("Generate Summary");
    assert.deepEqual(await p.getByRole("alert").allTextContents(), []);
    await p.locator("pre").waitFor();
    await fits(p);
    await capture(p, "filled-" + width);
    assert.equal((await copies(p)).length, 1);
    await activate("Designer");
    await fits(p);
    await capture(p, "designer-" + width);
    const edit = button(p, "Edit Loot");
    await edit.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const y = await p.evaluate(() => scrollY);
    await activate("Edit Loot");
    await fitsDialog(p);
    await fill(dialog(p), "Field label", "Temporary");
    await p.setViewportSize({ width, height: 425 });
    await fill(dialog(p), "Statement placeholder", "Temporary hint");
    await fitsDialog(p);
    await p.setViewportSize({ width, height: 875 });
    if (width < 500) await button(dialog(p), "Cancel").tap();
    else await p.keyboard.press("Escape");
    await dialog(p).waitFor({ state: "hidden" });
    assert.equal(await focused(edit), true, "Focus returned to the original button");
    assert.ok(
      Math.abs((await p.evaluate(() => scrollY)) - y) < 3,
      "Original scroll position restored",
    );
    await activate("Edit Ribbons");
    await fitsDialog(p);
    await capture(p, "settings-" + width);
    await p.addStyleTag({ content: ":root{font-size:24px}" });
    await fitsDialog(p);
    const clipped = await dialog(p)
      .locator("input:not([type=checkbox]), select")
      .evaluateAll((inputs) =>
        inputs
          .filter((el) => {
            const s = getComputedStyle(el);
            return (
              el.clientHeight &&
              el.clientHeight <
                parseFloat(s.fontSize) + parseFloat(s.paddingTop) + parseFloat(s.paddingBottom)
            );
          })
          .map((el) => el.getAttribute("aria-label")),
      );
    assert.deepEqual(clipped, [], "Larger text should fit in the controls");
    await p.keyboard.press("Escape");
    await fits(p);
    await activate("Session");
    assert.equal(await label(p, "Event summary").inputValue(), "Stays in the draft");
    await fits(p);
  });

test("instructions, form and preview scroll separately on desktop and together on phones", async (t) => {
  const p = await screen(t, 1120);
  await importGgs(p);
  await fill(p, "Game name", "Ruins");
  await fill(p, "Event summary", "A long adventure.\n".repeat(40));
  await click(p, "Generate Summary");
  await button(p, "Copy summary").waitFor();
  const panes = p.locator("main > div");
  const layout = () => panes.evaluateAll(([left, right]) => ({
    fullHeight: [left, right].every(el => Math.abs(el.getBoundingClientRect().bottom - innerHeight) < 1),
    footerInResults: right.contains(document.querySelector("footer")),
    positions: [left.scrollTop, right.scrollTop],
  }));
  await panes.evaluateAll(([left, right]) => {
    left.scrollTop = 80;
    right.scrollTop = 60;
  });
  const expected = { fullHeight: true, footerInResults: true, positions: [80, 60] };
  assert.deepEqual(await layout(), expected);
  await button(p, "Show Instructions").press("Enter");
  assert.deepEqual(await layout(), expected);
  for (const width of [1120, 830, 829, 390, 960]) {
    await p.setViewportSize({ width, height: 520 });
    const wide = width >= 830;
    const state = await p.evaluate(() => {
      const [help, form, output] = document.querySelectorAll(".workspace-header, main > div");
      window.scrollTo(0, 0);
      help.scrollTop = form.scrollTop = output.scrollTop = 0;
      const positions = () => [help.scrollTop, form.scrollTop, output.scrollTop, window.scrollY];
      form.scrollTop = 40;
      const afterForm = positions();
      output.scrollTop = 60;
      const afterOutput = positions();
      help.scrollTop = 30;
      return {
        afterForm, afterOutput, afterHelp: positions(),
        pageScroll: document.documentElement.scrollHeight > innerHeight,
        capped: help.clientHeight <= innerHeight * 0.45 + 1,
        clipped: [help, form, output].some((el) => el.scrollWidth > el.clientWidth),
      };
    });
    assert.deepEqual(state, {
      afterForm: wide ? [0, 40, 0, 0] : [0, 0, 0, 0],
      afterOutput: wide ? [0, 40, 60, 0] : [0, 0, 0, 0],
      afterHelp: wide ? [30, 40, 60, 0] : [0, 0, 0, 0],
      pageScroll: !wide,
      capped: wide,
      clipped: false,
    }, String(width));
  }
  await click(p, "Hide Instructions");
  assert.equal(await label(p, "Game name").inputValue(), "Ruins");
});

test("keyboard moves, duplicates, updates sections and checks deletion before undoing", async (t) => {
  const p = await screen(t, 1120);
  await importGgs(p);
  await p.getByText("Saved on this device", { exact: true }).waitFor();
  await p.reload();
  await label(p, "Event summary").waitFor();
  const key = async (name) => button(p, name).press("Enter");
  await p.keyboard.press("Tab");
  // Some browser settings include links in the Tab order, others skip them.
  if (await focused(p.getByRole("link", { name: "Return to PF2e Suite Portal" })))
    await p.keyboard.press("Tab");
  assert.ok(await focused(button(p, "Show Instructions")));
  await p.keyboard.press("Tab");
  assert.ok(await focused(button(p, "Session")));
  await p.keyboard.press("Tab");
  assert.ok(await focused(button(p, "Designer")));
  await p.keyboard.press("Enter");
  await key("Duplicate section Rewards");
  await key("Move section Rewards copy up");
  const legends = () =>
    p.locator('.entry-pane [aria-label="Sections"] > [data-reorder-row] > fieldset > legend').allTextContents();
  assert.deepEqual(await legends(), ["Game Information", "Rewards copy", "Rewards"]);
  await key("Edit section Rewards copy");
  await fill(dialog(p), "Section name", "Other rewards");
  await key("Save");
  await key("Duplicate Event summary");
  await key("Move Event summary copy up");
  await key("Edit Event summary copy");
  await label(dialog(p), "Section").selectOption({ label: "Other rewards" });
  await key("Save");
  assert.equal(
    await button(
      p.getByRole("group", { name: "Other rewards", exact: true }),
      "Edit Event summary copy",
    ).count(),
    1,
  );
  await key("Edit section Other rewards");
  const warnings = [];
  p.once("dialog", async (d) => {
    warnings.push(d.message());
    await d.dismiss();
  });
  await key("Remove section");
  assert.equal(await dialog(p).count(), 1);
  p.once("dialog", async (d) => {
    warnings.push(d.message());
    await d.accept();
  });
  await key("Remove section");
  assert.deepEqual(await legends(), ["Game Information", "Rewards"]);
  assert.match(warnings[0], /section and its fields/);
  await key("Undo");
  assert.equal(await button(p, "Edit section Other rewards").count(), 1);
  await key("Message layout");
  await key("Customize order");
  await key("Form");
  await key("Edit Event summary copy");
  p.once("dialog", async (d) => {
    warnings.push(d.message());
    await d.accept();
  });
  await key("Remove field");
  assert.match(warnings[2], /message blocks/);
  await key("Undo");
  assert.equal(await button(p, "Edit Event summary copy").count(), 1);
  assert.deepEqual(await copies(p), []);
});
