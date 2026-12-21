import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { launchBrowser } from "./browser/launch.mjs";
import { preview } from "vite";
import { devices } from "playwright";

const standalone = pathToFileURL(resolve(process.env.RELEASE_HTML || "dist-single/Game-Summary.html")).href;
let browser, server;
before(async () => {
  browser = await launchBrowser();
  server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
    logLevel: "error",
  });
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function open(
  t,
  {
    profile = { viewport: { width: 390, height: 740 }, isMobile: true, hasTouch: true },
    storage = false,
  } = {},
) {
  const context = await browser.newContext(profile);
  const p = await context.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(5000);
  await p.addInitScript((storage) => {
    if (!storage)
      Object.defineProperty(window, "indexedDB", {
        get() {
          throw Error("Storage denied");
        },
      });
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  }, storage);
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, []);
  });
  return p;
}
async function exercise(p) {
  await p
    .getByText(/Storage unavailable/)
    .first()
    .waitFor();
  const button = (name) => p.getByRole("button", { name, exact: true });
  await p.getByLabel("Recap", { exact: true }).fill("Offline *test* $& @everyone");
  await button("Generate Summary").click();
  await p.getByText(/copy manually/i).waitFor();
  assert.match(await p.locator("pre").innerText(), /Offline \\\*test\\\* \$& @\u200beveryone/);
  await button("Files").click();
  await button("Export session").click();
  const pending = p.waitForEvent("download");
  await button("Download file").click();
  const file = await pending;
  const raw = await readFile(await file.path(), "utf8");
  assert.equal(JSON.parse(raw).kind, "session");
  assert.ok(raw.includes("Offline *test* $& @everyone"));
  await button("Designer").click();
  await button("Edit Players").click();
  await button("Cancel").click();
}

test("the Pages build targets the Summary domain and includes the installable app", async () => {
  assert.equal((await readFile("dist/CNAME", "utf8")).trim(), "summary.tuhsrpg.com");
  const app = JSON.parse(await readFile("dist/manifest.webmanifest", "utf8"));
  assert.equal(app.start_url, "/");
  assert.equal(app.scope, "/");
  assert.equal(app.display, "standalone");
  const html = await readFile("dist/index.html", "utf8");
  const legacy = JSON.parse(await readFile("dist/manifest.json", "utf8"));
  assert.deepEqual(legacy.icons, app.icons);
  for (const size of [192, 512]) {
    const icon = app.icons.find((item) => item.sizes === size + "x" + size);
    const source = await readFile(`public/icon-${size}.png`);
    const hash = createHash("sha256").update(source).digest("hex").slice(0, 12);
    assert.equal(icon.src, `/icon-${size}-${hash}.png`);
    if (size === 192) {
      assert.ok(html.includes(`rel="apple-touch-icon" href="${icon.src}"`));
      assert.ok(html.includes(`rel="icon" type="image/png" href="${icon.src}"`));
    }
    const bytes = await readFile("dist" + icon.src);
    assert.ok(bytes.equals(source));
    assert.equal(bytes.readUInt32BE(16), size);
    assert.equal(bytes.readUInt32BE(20), size);
  }
  assert.match(html, /serviceWorker\.register\(['"]\/sw\.js/);
});

test("the self-contained HTML runs directly offline with no other files, clipboard or database", async (t) => {
  const p = await open(t);
  const external = [];
  p.on("request", (r) => {
    if (!r.isNavigationRequest() && !r.url().startsWith("data:") && !r.url().startsWith("blob:"))
      external.push(r.url());
  });
  await p.context().setOffline(true);
  await p.goto(standalone);
  await exercise(p);
  assert.deepEqual(external, []);
});

async function offlineWebApp(p) {
  const url = server.resolvedUrls.local[0];
  await p.goto(url);
  assert.equal(await p.locator("link[rel=manifest]").count(), 1);
  await p.evaluate(async () => {
    const { active } = await navigator.serviceWorker.ready;
    if (active.state !== "activated")
      await new Promise((resolve) => {
        active.addEventListener("statechange", () => {
          if (active.state === "activated") resolve();
        });
      });
  });
  await p.reload();
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.context().setOffline(true);
  const response = await p.reload();
  assert.ok(response.fromServiceWorker());
}

test(
  "the web build has one manifest and a cached offline session remains exportable",
  { timeout: 20000 },
  async (t) => {
    const p = await open(t);
    await offlineWebApp(p);
    const app = JSON.parse(await readFile("dist/manifest.webmanifest", "utf8"));
    for (const { src, sizes } of app.icons) {
      const width = await p.evaluate(async (path) => {
        const image = new Image();
        image.src = path;
        await image.decode();
        return image.naturalWidth;
      }, src);
      assert.equal(sizes, `${width}x${width}`);
    }
    await exercise(p);
  },
);

test("an imported catalog template remains available offline in the standalone app", async (t) => {
  const p = await open(t, { storage: true });
  await p.goto(standalone);
  const item = { name: "Covalon.template.json", type: "file", size: 12449 };
  await p.route("https://api.github.com/**", route => route.fulfill({ json: [item] }));
  await p.route("https://raw.githubusercontent.com/**", async route =>
    route.fulfill({ body: await readFile("docs/examples/Covalon.template.json") }));
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Files");
  await click("Browse curated templates");
  await click("Preview Covalon");
  await click("Import copy");
  const selected = p.getByLabel("Template", { exact: true }).locator("option:checked");
  assert.equal(await selected.innerText(), "Covalon");
  await p.getByText("Saved on this device", {exact:true}).waitFor();
  await p.unrouteAll();
  await p.context().setOffline(true);
  await p.reload();
  assert.equal(await selected.innerText(), "Covalon");
  await click("Files");
  await click("Browse curated templates");
  await p.getByRole("alert").waitFor();
  await click("Back");
  await p.getByRole("button", {name:"Import template or session"}).waitFor();
});

test(
  "the offline HTML exchanges files with a separate cached mobile profile after a restart",
  { timeout: 35000 },
  async (t) => {
    const desktop = await open(t, {
      profile: { viewport: { width: 1120, height: 870 } },
      storage: true,
    });
    const model = process.env.BROWSER_CHANNEL === "webkit" ? "iPhone 13" : "Pixel 5";
    const mobile = await open(t, { profile: devices[model], storage: true });
    await offlineWebApp(mobile);
    await desktop.context().setOffline(true);
    await desktop.goto(standalone);
    const button = (p, name) => p.getByRole("button", { name, exact: true }).click();
    const field = (p, name) => p.getByLabel(name, { exact: true });
    async function transfer(p, file) {
      await button(p, "Files");
      const choosing = p.waitForEvent("filechooser");
      await button(p, "Import template or session");
      await (await choosing).setFiles(file);
      await button(p, "Import copy");
    }
    async function unpack(p, action) {
      await button(p, "Files");
      await button(p, action);
      const pending = p.waitForEvent("download");
      await button(p, "Download file");
      const download = await pending;
      return {
        name: download.suggestedFilename(),
        mimeType: "application/json",
        buffer: await readFile(await download.path()),
      };
    }
    await transfer(desktop, resolve("docs/examples/Friday-Mystery.template.json"));
    await field(desktop, "GM notes").fill("Desktop only");
    const shared = await unpack(desktop, "Share template");
    assert.doesNotMatch(shared.buffer.toString(), /Desktop only/);
    await transfer(mobile, shared);
    await field(mobile, "Session title").fill("Ferry at midnight");
    await field(mobile, "GM notes").fill("Phone only");
    await button(mobile, "+ Add clue");
    await field(mobile, "Clue 1").fill("Brass key");
    await mobile.getByText("Saved on this device").waitFor();
    const restored = await mobile.reload();
    assert.ok(restored.fromServiceWorker());
    await mobile.getByText("Saved on this device").waitFor();
    assert.equal(await field(mobile, "Clue 1").inputValue(), "Brass key");
    await button(mobile, "Generate Summary");
    const post = await mobile.locator("pre").innerText();
    assert.match(post, /Brass key/);
    assert.doesNotMatch(post, /Phone only|Desktop only/);
    const session = await unpack(mobile, "Export session");
    await transfer(desktop, session);
    assert.equal(await field(desktop, "GM notes").inputValue(), "Phone only");
    await button(desktop, "Generate Summary");
    assert.equal(await desktop.locator("pre").innerText(), post);
  },
);
