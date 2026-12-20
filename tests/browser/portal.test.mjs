import { test } from "node:test";
import assert from "node:assert/strict";
import { screen, fits } from "./helpers.mjs";

const portal = "https://tools.tuhsrpg.com/";
const back = (p) => p.getByRole("link", { name: "Return to PF2e Suite Portal" });
const opacity = (p) =>
  back(p)
    .getByText("← Return")
    .evaluate((el) => getComputedStyle(el).opacity);

test("Return expands on hover and keyboard focus and opens the portal", async (t) => {
  const p = await screen(t);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.route(portal, (route) => route.fulfill({ body: "Portal" }));
  assert.equal(await back(p).getAttribute("href"), portal);
  assert.equal(await opacity(p), "0");
  await back(p).hover();
  assert.equal(await opacity(p), "1");
  await p.mouse.move(0, 0);
  // WebKit can skip links in its default Tab order depending on system settings.
  await back(p).focus();
  assert.equal(await opacity(p), "1");
  await p.keyboard.press("Enter");
  await p.waitForURL(portal);
});

test("a phone tap reveals Return before a second tap navigates", async (t) => {
  const p = await screen(t, 320);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.route(portal, (route) => route.fulfill({ body: "Portal" }));
  const initial = p.url();
  const height = (await p.locator("h1").boundingBox()).height;
  await back(p).tap();
  assert.equal(p.url(), initial);
  assert.equal(await opacity(p), "1");
  const link = await back(p).boundingBox();
  const title = await p.locator("h1").boundingBox();
  assert.ok(link.x + link.width <= title.x);
  assert.equal(title.height, height);
  await fits(p);
  await back(p).tap();
  await p.waitForURL(portal);
});

test("Return hides during page fullscreen and returns after exit", async (t) => {
  const p = await screen(t);
  if (!(await p.evaluate(() => document.fullscreenEnabled)))
    return t.skip("Fullscreen API unavailable in this browser");
  await back(p).waitFor();
  await p.evaluate(() => document.documentElement.requestFullscreen());
  await back(p).waitFor({ state: "detached" });
  await p.evaluate(() => document.exitFullscreen());
  await back(p).waitFor();
});

test("Return follows the display mode and stays hidden on iOS home screens", async (t) => {
  const p = await screen(t, 390);
  await p.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    const mode = new EventTarget();
    mode.matches = false;
    window.matchMedia = (q) => (q === "(display-mode: browser)" ? mode : original(q));
    window.setBrowserMode = (value) => {
      mode.matches = value;
      mode.dispatchEvent(new Event("change"));
    };
  });
  await p.reload();
  await p.locator("h1").waitFor();
  assert.equal(await back(p).count(), 0);
  await p.evaluate(() => window.setBrowserMode(true));
  await back(p).waitFor();
  await p.evaluate(() => window.setBrowserMode(false));
  await back(p).waitFor({ state: "detached" });
  await p.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await p.reload();
  await p.locator("h1").waitFor();
  await p.evaluate(() => window.setBrowserMode(true));
  assert.equal(await back(p).count(), 0);
});
