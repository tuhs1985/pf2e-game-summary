import { test } from "node:test";
import assert from "node:assert/strict";
import { screen, click, button, label, fill, fits } from "./helpers.mjs";
import { importGgs } from "./globetrotters.mjs";
import ggs from "../../templates/GGS.template.json" with { type: "json" };

async function compact(p, count = 3) {
  const file = structuredClone(ggs);
  file.template.name = "Reordering example";
  file.template.layout = null;
  file.template.sections = Array.from({ length: 3 }, (_, s) => ({
    ...file.template.sections[0],
    id: "section" + s,
    name: "Section " + s,
    fields: Array.from({ length: s === 0 ? count : 1 }, (_, i) => ({
      ...file.template.sections[0].fields[0],
      id: "field" + s + "-" + i,
      label: "Field " + s + "-" + i,
    })),
  }));
  await click(p, "Files");
  const chooser = p.waitForEvent("filechooser");
  await click(p, "Import template or session");
  await (
    await chooser
  ).setFiles({
    name: "reorder.template.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(file)),
  });
  await click(p, "Import copy");
  await click(p, "Designer");
}

const rows = (list) => list.locator(":scope > [data-reorder-row]");
const order = (list) =>
  rows(list).evaluateAll((els) => els.map((el) => el.dataset.reorderRow));
async function begin(p, list, from, to) {
  const source = rows(list).nth(from).locator(".drag-grip").first();
  await source.scrollIntoViewIfNeeded();
  const a = await source.boundingBox();
  const target = rows(list).nth(to);
  let b = await target.boundingBox();
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await p.mouse.down();
  const clip = await source.evaluate((el) => {
    const pane =
      el.closest("dialog") || (innerWidth >= 830 && el.closest(".entry-pane"));
    const box = pane
      ? pane.getBoundingClientRect()
      : { top: 0, bottom: innerHeight };
    return {
      top: Math.max(0, box.top),
      bottom: Math.min(innerHeight, box.bottom),
    };
  });
  if (
    b.y + b.height / 2 > clip.bottom - 90 ||
    b.y + b.height / 2 < clip.top + 90
  ) {
    await p.mouse.move(
      a.x + a.width / 2,
      to > from ? clip.bottom - 8 : clip.top + 8,
      { steps: 10 },
    );
    const id = await target.getAttribute("data-reorder-row");
    await p.waitForFunction(
      ({ id, clip, down }) => {
        const row = Array.from(
          document.querySelectorAll("[data-reorder-row]"),
        ).find((el) => el.dataset.reorderRow === id);
        const box = row.getBoundingClientRect(),
          mid = box.top + box.height / 2;
        return down ? mid < clip.bottom - 90 : mid > clip.top + 90;
      },
      { id, clip, down: to > from },
    );
    b = await target.boundingBox();
  }
  await p.mouse.move(b.x + 10, b.y + b.height / 2 + (to > from ? 5 : -5), {
    steps: 10,
  });
  return source;
}
for (const width of [375, 830, 930]) {
  test("grip reorder, cancel, focus and Undo at " + width, async (t) => {
    const p = await screen(t, width);
    await importGgs(p);
    await click(p, "Designer");
    const list = p.locator(
      '[data-reorder-list][aria-label="Game Information fields"]',
    );
    const original = await order(list);
    const grip = await begin(p, list, 0, 1);
    assert.deepEqual(
      await order(list),
      original,
      "Draft unchanged until release",
    );
    await p.mouse.up();
    await p.waitForFunction(
      (id) =>
        document.activeElement?.closest("[data-reorder-row]")?.dataset
          .reorderRow === id,
      original[0],
    );
    assert.deepEqual(await order(list), [
      original[1],
      original[0],
      ...original.slice(2),
    ]);
    await click(p, "Undo");
    assert.deepEqual(await order(list), original);
    await begin(p, list, 0, 1);
    await p.keyboard.press("Escape");
    await p.mouse.up();
    assert.deepEqual(await order(list), original);
    assert.equal(await button(p, "Undo").isDisabled(), true);
    await grip.click();
    assert.deepEqual(await order(list), original, "A tap does nothing");
    await begin(p, list, 0, 1);
    await p.mouse.move(1, 1);
    await p.mouse.up();
    assert.deepEqual(await order(list), original, "Outside release cancels");
    await button(p, "Move Game name down").press("Enter");
    assert.deepEqual(await order(list), [
      original[1],
      original[0],
      ...original.slice(2),
    ]);
    await click(p, "Undo");
    await p.setViewportSize({ width: width === 375 ? 930 : 375, height: 875 });
    assert.deepEqual(await order(list), original);
    await fits(p);
  });
}

test("sections and custom message blocks use the same ordering controls", async (t) => {
  const p = await screen(t, 930);
  await importGgs(p);
  await click(p, "Designer");
  const sections = p.locator('[data-reorder-list][aria-label="Sections"]');
  const original = await order(sections);
  // Scroll tall sections past the first midpoint using their grips.
  await button(p, "Move section Game Information down").click();
  assert.deepEqual(await order(sections), [...original].reverse());
  await click(p, "Undo");
  await click(p, "Message layout");
  await click(p, "Customize order");
  const blocks = p.locator('[data-reorder-list][aria-label="Message blocks"]');
  const before = await order(blocks);
  await begin(p, blocks, 0, 1);
  await p.mouse.up();
  assert.deepEqual(await order(blocks), [
    before[1],
    before[0],
    ...before.slice(2),
  ]);
  await click(p, "Undo");
  assert.deepEqual(await order(blocks), before);
  await click(p, "Form");
  await click(
    p.getByRole("group", { name: "Game Information", exact: true }),
    "+ Add field",
  );
  await fill(p, "Field label", "Custom records");
  await label(p, "Field type").selectOption({ label: "Custom list" });
  await fill(p, "Column 1 label", "First");
  await click(p, "+ Add column");
  await fill(p, "Column 2 label", "Second");
  await click(p.getByRole("dialog"), "Save");
  await click(p, "Edit Custom records");
  const columns = p.locator('[data-reorder-list][aria-label="Row columns"]');
  const initial = await order(columns);
  await begin(p, columns, 0, 1);
  await p.mouse.up();
  assert.deepEqual(await order(columns), [...initial].reverse());
  await click(p.getByRole("dialog"), "Cancel");
  await click(p, "Edit Custom records");
  assert.deepEqual(
    await order(columns),
    initial,
    "Cancel restores column order",
  );
});

test("failed saves preserve Designer edits and a retry can save and use", async (t) => {
  const p = await screen(t, 930);
  await importGgs(p);
  await p.getByText("Saved on this device", { exact: true }).waitFor();
  await click(p, "Designer");
  await fill(p, "Template name", "My edited template");
  await p.evaluate(() => {
    window.originalTransaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (...args) {
      if (args[1] === "readwrite") throw Error("Test storage failure");
      return window.originalTransaction.apply(this, args);
    };
  });
  await click(p, "Save and use");
  await p
    .getByRole("alert")
    .getByText(/Could not save/)
    .waitFor();
  assert.equal(
    await label(p, "Template name").inputValue(),
    "My edited template",
  );
  assert.equal(
    await button(p, "Designer").getAttribute("aria-pressed"),
    "true",
  );
  await p.evaluate(() => {
    IDBDatabase.prototype.transaction = window.originalTransaction;
  });
  await click(p, "Save and use");
  await label(p, "Event summary").waitFor();
  await p.reload();
  await label(p, "Event summary").waitFor();
  assert.equal(
    await label(p, "Template").locator("option:checked").innerText(),
    "My edited template",
  );
});

for (const width of [375, 829, 830, 930]) {
  test("touch moves first to last and last to first at " + width, async (t) => {
    const p = await screen(t, width);
    await compact(p);
    const list = p.locator(
      '[data-reorder-list][aria-label="Section 0 fields"]',
    );
    const original = await order(list);
    const cdp = await p.context().newCDPSession(p);
    async function touch(from, to, cancel = false) {
      const grip = rows(list).nth(from).locator(".drag-grip").first();
      await grip.scrollIntoViewIfNeeded();
      const a = await grip.boundingBox(),
        b = await rows(list).nth(to).boundingBox();
      const x = a.x + a.width / 2,
        y = to > from ? b.y + b.height - 2 : b.y + 2;
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y: a.y + a.height / 2 }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x, y }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: cancel ? "touchCancel" : "touchEnd",
        touchPoints: [],
      });
    }
    await touch(0, 2);
    assert.deepEqual(await order(list), [
      original[1],
      original[2],
      original[0],
    ]);
    await touch(2, 0);
    assert.deepEqual(await order(list), original);
    await click(p, "Undo");
    await click(p, "Undo");
    assert.equal(await button(p, "Undo").isDisabled(), true);
    await touch(0, 2, true);
    assert.deepEqual(await order(list), original);
    assert.equal(await button(p, "Undo").isDisabled(), true);
    await fits(p);
  });
}

for (const width of [375, 930]) {
  test("edge scroll targets only the editor or page at " + width, async (t) => {
    const p = await screen(t, width);
    await compact(p, 22);
    const list = p.locator(
      '[data-reorder-list][aria-label="Section 0 fields"]',
    );
    const original = await order(list);
    const grip = rows(list).first().locator(".drag-grip");
    await grip.scrollIntoViewIfNeeded();
    const a = await grip.boundingBox();
    const before = await p.evaluate(() => ({
      page: window.scrollY,
      editor: document.querySelector(".entry-pane").scrollTop,
      preview: document.querySelector(".results-pane").scrollTop,
    }));
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await p.mouse.down();
    await p.mouse.move(a.x + a.width / 2, 860, { steps: 8 });
    await p.waitForFunction(
      ({ before, wide }) =>
        wide
          ? document.querySelector(".entry-pane").scrollTop > before.editor + 50
          : window.scrollY > before.page + 50,
      { before, wide: width >= 830 },
    );
    assert.equal(
      await p.locator(".results-pane").evaluate((el) => el.scrollTop),
      before.preview,
    );
    await p.keyboard.press("Escape");
    await p.mouse.up();
    const box = await button(p, "Save and use").boundingBox();
    assert(
      box.y >= 0 && box.y + box.height <= 875,
      "Save actions remain visible after dragging",
    );
    assert.deepEqual(await order(list), original);
    assert.equal(await button(p, "Undo").isDisabled(), true);
  });
}

test("section grips, pen dragging and lost capture preserve list boundaries", async (t) => {
  const p = await screen(t, 930);
  await compact(p, 1);
  const list = p.locator('[data-reorder-list][aria-label="Sections"]');
  const original = await order(list);
  const grip = await begin(p, list, 0, 1);
  await p.mouse.up();
  assert.deepEqual(await order(list), [original[1], original[0], original[2]]);
  await click(p, "Undo");
  const penGrip = rows(list).first().locator(".drag-grip").first();
  await penGrip.scrollIntoViewIfNeeded();
  const penA = await penGrip.boundingBox(),
    penB = await rows(list).nth(1).boundingBox();
  const pen = await p.context().newCDPSession(p);
  const penX = penA.x + penA.width / 2;
  await pen.send("Input.dispatchMouseEvent", {
    type: "mousePressed",
    x: penX,
    y: penA.y + penA.height / 2,
    button: "left",
    buttons: 1,
    clickCount: 1,
    pointerType: "pen",
  });
  await pen.send("Input.dispatchMouseEvent", {
    type: "mouseMoved",
    x: penX,
    y: penB.y + penB.height - 2,
    button: "left",
    buttons: 1,
    pointerType: "pen",
  });
  await pen.send("Input.dispatchMouseEvent", {
    type: "mouseReleased",
    x: penX,
    y: penB.y + penB.height - 2,
    button: "left",
    buttons: 0,
    clickCount: 1,
    pointerType: "pen",
  });
  assert.deepEqual(await order(list), [original[1], original[0], original[2]]);
  await click(p, "Undo");
  await grip.evaluate((el) =>
    el.addEventListener(
      "pointerdown",
      (e) => {
        el.dataset.pointer = e.pointerId;
      },
      { once: true },
    ),
  );
  await begin(p, list, 0, 1);
  await grip.evaluate((el) =>
    el.releasePointerCapture(Number(el.dataset.pointer)),
  );
  await p.mouse.up();
  assert.deepEqual(await order(list), original);
  const fields = p.locator(
    '[data-reorder-list][aria-label="Section 0 fields"]',
  );
  const fieldGrip = rows(fields).first().locator(".drag-grip");
  await fieldGrip.scrollIntoViewIfNeeded();
  const a = await fieldGrip.boundingBox(),
    b = await rows(list).nth(1).boundingBox();
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await p.mouse.down();
  await p.mouse.move(b.x + 20, b.y + 10, { steps: 8 });
  await p.mouse.up();
  assert.deepEqual(await order(list), original);
  assert.equal(
    await rows(fields).count(),
    1,
    "Cannot drop a field into another list",
  );
});

for (const width of [375, 930]) {
  test("Designer save pair is compact and anchored at the bottom at " + width, async t => {
    const p = await screen(t, width);
    await importGgs(p);
    await click(p, "Designer");
    const footer = p.locator(".design-actions");
    assert.equal(await footer.evaluate(el => el === el.parentElement.lastElementChild), true);
    const save = await button(p, "Save template").boundingBox();
    const use = await button(p, "Save and use").boundingBox();
    assert.equal(save.height, use.height);
    assert(save.height <= 36);
    assert(Math.abs(save.width - use.width) < 1);
    assert.equal(save.y, use.y);
    assert(save.y >= 0 && use.y + use.height <= 875);
    await click(p, "Message layout");
    const after = await button(p, "Save and use").boundingBox();
    assert(after.y >= 0 && after.y + after.height <= 875);
    await fits(p);
  });
}

test("Save template preserves Message layout and sample values", async (t) => {
  const p = await screen(t, 930);
  await importGgs(p);
  await click(p, "Designer");
  await click(p, "Try form");
  await fill(p.locator(".results-pane"), "Game name", "Sample only");
  await click(p, "Message layout");
  await click(p, "Customize order");
  await click(p, "Save template");
  await p.getByText("Saved on this device", { exact: true }).waitFor();
  assert.equal(
    await button(p, "Message layout").getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    await label(p.locator(".results-pane"), "Game name").inputValue(),
    "Sample only",
  );
});
