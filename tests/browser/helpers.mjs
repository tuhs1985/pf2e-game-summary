import { launchBrowser } from "./launch.mjs";
import { createServer } from "vite";
import { before, after } from "node:test";
import assert from "node:assert/strict";

let server, browser;
before(async () => {
  server = await createServer({
    server: { host: "127.0.0.1", port: 0, open: false },
    logLevel: "error",
  });
  await server.listen();
  browser = await launchBrowser();
});
after(async () => {
  await browser?.close();
  await server?.close();
});
export const button = (p, name) => p.getByRole("button", { name, exact: true });
export const label = (p, name) => p.getByLabel(name, { exact: true });
export const click = (p, name) => button(p, name).click();
export const fill = (p, name, value) => label(p, name).fill(value);
export async function screen(t, width = 1120, { denied = false, storage = true } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 875 },
    isMobile: width < 500,
    hasTouch: width < 500,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.addInitScript(
    ({ denied, storage }) => {
      // Avoid touching the system clipboard or depending on its permissions.
      window.copies = [];
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            if (denied) throw Error("Permission denied");
            window.copies.push(text);
          },
        },
      });
      if (!storage)
        Object.defineProperty(window, "indexedDB", {
          get() {
            throw Error("Storage denied");
          },
        });
    },
    { denied, storage },
  );
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, []);
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.getByRole("heading", { name: "Game Summary", exact: true }).waitFor();
  return page;
}
export const copies = (p) => p.evaluate(() => window.copies);
export async function fits(p) {
  const extra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(extra <= 0, "Page wider than viewport by " + extra + "px");
}
