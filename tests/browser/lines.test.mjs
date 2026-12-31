import { test } from "node:test";
import assert from "node:assert/strict";
import {
  button,
  click,
  copies,
  fill,
  fits,
  label,
  screen,
} from "./helpers.mjs";
const sizes = [375, 930];
for (const width of sizes)
  test("Compose, reorder, cancel and undo a line at " + width, async (t) => {
    const p = await screen(t, width);
    const d = p.getByRole("dialog");
    await click(p, "Designer");
    await click(p, "Message layout");
    if (width < 500) await button(p, "+ Add line").tap();
    else await click(p, "+ Add line");
    const field = label(d, "Field");
    assert.equal(await field.inputValue(), "");
    assert.equal(
      await field.locator("optgroup").getAttribute("label"),
      "Session",
    );
    assert.ok(await button(d, "Apply").isDisabled());
    if (width === 930) await field.press("End");
    else await field.selectOption({ label: "Recap" });
    assert.equal(await label(d, "Line label").inputValue(), "Recap");
    await fill(d, "Line label", "");
    await field.selectOption({ label: "Players" });
    assert.equal(await label(d, "Line label").inputValue(), "");
    await d.getByText("Formatting", { exact: true }).click();
    await fill(d, "Field label", "Party");
    await fill(d, "Before", "(");
    await fill(d, "After", ")");
    await click(d, "+ Text");
    assert.ok(
      await label(d, "Text").evaluate((el) => document.activeElement === el),
    );
    await fill(d, "Text", "Done");
    await d.getByText("Formatting", { exact: true }).click();
    await label(d, "Separator").selectOption({ label: "Pipe (|)" });
    const sample = d.locator(".post");
    assert.equal(await sample.innerText(), "Party: (Ellis) | Done");
    await label(d, "Example").selectOption({ label: "Without Players" });
    assert.equal(await sample.innerText(), "Done");
    await label(d, "Example").selectOption({ index: 0 });
    await click(d, "Move Done up");
    assert.equal(await sample.innerText(), "Done Party: (Ellis)");
    await click(d, "Move Done down");
    assert.equal(await sample.innerText(), "Party: (Ellis) | Done");
    await fits(p);
    assert.ok(await d.evaluate((el) => el.scrollWidth <= el.clientWidth));
    await p.setViewportSize({ width: 829, height: 840 });
    await p.setViewportSize({ width: 830, height: 840 });
    await click(d, "Apply");
    const row = button(p, "Players · Done");
    await row.waitFor();
    await p.waitForFunction(
      () => document.activeElement?.textContent === "Players · Done",
    );
    await row.click();
    await fill(d, "Line label", "Ignore me");
    await p.keyboard.press("Escape");
    assert.ok(await row.evaluate((el) => el === document.activeElement));
    await click(p, "Undo");
    assert.equal(await row.count(), 0);
    await button(p, "Customize order").waitFor();
    assert.deepEqual(await copies(p), []);
  });
test("Covalon imports as one editable date line, supports grip reordering and preserves output on cancel", async (t) => {
  const p = await screen(t, 930);
  await click(p, "Files");
  const chooser = p.waitForEvent("filechooser");
  await click(p, "Import template or session");
  await (await chooser).setFiles("templates/Covalon.template.json");
  await click(p, "Import copy");
  await click(p, "Designer");
  await click(p, "Message layout");
  await click(p, "Markdown");
  const before = await p.locator("pre").innerText();
  const d = p.getByRole("dialog");
  await click(p, "Date · Type · APL");
  const names = () => d.locator(".name").allTextContents();
  assert.deepEqual(await names(), ["Date", "Type", "APL"]);
  const grip = button(d, "Drag Type");
  const a = await grip.boundingBox();
  const b = await button(d, "APL").boundingBox();
  await p.mouse.move(a.x + 8, a.y + 8);
  await p.mouse.down();
  await p.mouse.move(b.x + 10, b.y + b.height - 2, { steps: 8 });
  await p.mouse.up();
  assert.deepEqual(await names(), ["Date", "APL", "Type"]);
  await click(d, "Cancel");
  assert.equal(await p.locator("pre").innerText(), before);
  await click(p, "Date · Type · APL");
  await click(d, "Apply");
  assert.equal(await p.locator("pre").innerText(), before);
  await label(p, "Show Date · Type · APL").uncheck();
  assert.doesNotMatch(await p.locator("pre").innerText(), /Dungeon/);
  await click(p, "Undo");
  assert.equal(await p.locator("pre").innerText(), before);
});

test("New checks names and leaves the active session alone", async (t) => {
  const p = await screen(t, 375);
  await fill(p, "Recap", "Keep this session");
  await click(p, "Designer");
  await click(p, "New");
  const d = p.getByRole("dialog");
  await fill(d, "New template name", "Simple Recap");
  assert.ok(await button(d, "Create").isDisabled());
  await fill(d, "New template name", "Campaign notes");
  await click(d, "Create");
  assert.equal(await label(p, "Template name").inputValue(), "Campaign notes");
  await p.getByText("Session uses Simple Recap").waitFor();
  assert.equal(await button(p, "Edit Recap").count(), 0);
  p.once("dialog", (dialog) => dialog.accept());
  await click(p, "Session");
  assert.equal(await label(p, "Recap").inputValue(), "Keep this session");
});
test("a composed line with conditional wrappers survives saving, reload and sharing", async (t) => {
  const p = await screen(t, 375);
  await click(p, "Designer");
  await click(p, "Duplicate template");
  await fill(p, "Template name", "My game");
  await click(p, "Message layout");
  await click(p, "+ Add line");
  const d = p.getByRole("dialog");
  await label(d, "Field").selectOption({ label: "Recap" });
  await fill(d, "Line label", "Today");
  await d.getByText("Formatting", { exact: true }).click();
  await fill(d, "Before", "(");
  await fill(d, "After", ")");
  await click(d, "+ Text");
  await fill(d, "Text", "Done");
  await d.getByText("Line formatting").click();
  await label(d, "Display").selectOption({ label: "Quote" });
  await label(d, "Show when").selectOption({ label: "All fields have output" });
  await label(d, "Example").selectOption({ label: "Without Recap" });
  await d.getByText("Hidden for this sample.").waitFor();
  await click(d, "Apply");
  await click(p, "Save and use");
  await p.getByText("Saved on this device", { exact: true }).waitFor();
  await p.reload();
  await fill(p, "Recap", "A");
  await click(p, "Generate Summary");
  assert.equal((await copies(p)).at(-1), "A\n\n> **Today:** (A) Done");
  await click(p, "Files");
  const download = p.waitForEvent("download");
  await click(p, "Share template");
  await click(p, "Download file");
  const file = await (await download).path();
  const { readFile } = await import("node:fs/promises");
  const { openFile } = await import("../../src/core/files.ts");
  const shared = openFile(await readFile(file, "utf8")).template;
  assert.equal(shared.layout.at(-2).line.label, "Today");
  assert.equal(shared.layout.at(-1).text, "Done");
});
