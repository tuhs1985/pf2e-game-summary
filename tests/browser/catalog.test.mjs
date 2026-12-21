import { test } from "node:test";
import assert from "node:assert/strict";
import { screen, click, button, label, fill, fits } from "./helpers.mjs";
import { readFile } from "node:fs/promises";

const listing =
  "https://api.github.com/repos/tuhs1985/pf2e-game-summary/contents/templates?ref=main";
const raw = "https://raw.githubusercontent.com/tuhs1985/pf2e-game-summary/main/templates/";
const files = ["GGS", "Covalon"].map((name) => ({
  name: name + ".template.json",
  type: "file",
  size: 12345,
}));

test("phone previews and imports independent curated copies only on request", async (t) => {
  const p = await screen(t, 320);
  const requests = [];
  await p.route("https://api.github.com/**", (route) => {
    requests.push(route.request().url());
    return route.fulfill({ json: files });
  });
  await p.route("https://raw.githubusercontent.com/**", async (route) => {
    requests.push(route.request().url());
    return route.fulfill({ body: await readFile("docs/examples/GGS.template.json") });
  });
  await fill(p, "Session title", "Private recap");
  await click(p, "Files");
  assert.deepEqual(requests, []);
  await click(p, "Browse curated templates");
  await button(p, "Preview Covalon").waitFor();
  await fits(p);
  await click(p, "Preview GGS");
  await button(p, "Import copy").waitFor();
  await p.getByRole("dialog").getByText("Rewards", { exact: true }).waitFor();
  assert.deepEqual(requests, [listing, raw + "GGS.template.json"]);
  await click(p, "Back");
  await click(p, "Preview GGS");
  await click(p, "Import copy");
  await label(p, "Event summary").waitFor();
  assert.equal(requests.length, 3);
  await click(p, "Files");
  await click(p, "Browse curated templates");
  await click(p, "Preview GGS");
  await click(p, "Import copy");
  await p.getByText("Saved on this device", { exact: true }).waitFor();
  await p.reload();
  await label(p, "Event summary").waitFor();
  assert.match(
    await label(p, "Template").locator("option:checked").innerText(),
    /Globetrotters Society \(copy\)/,
  );
  assert.equal(requests.length, 5);
  await click(p, "Drafts");
  await click(p, "Resume Private recap");
});

test("catalog failures, retry and cancellation preserve local work", async (t) => {
  const p = await screen(t);
  await fill(p, "Recap", "Keep me");
  let first = true;
  await p.route(listing, (route) => {
    if (first) {
      first = false;
      return route.fulfill({ status: 403 });
    }
    return route.fulfill({ json: files });
  });
  await p.route(raw + "*", (route) => route.fulfill({ body: "{}" }));
  await click(p, "Files");
  await click(p, "Browse curated templates");
  await p.getByRole("alert").waitFor();
  await click(p, "Retry");
  await click(p, "Preview GGS");
  await p.getByRole("alert").waitFor();
  assert.equal(await button(p, "Import copy").count(), 0);
  await click(p, "Back");
  await button(p, "Import template or session").waitFor();
  await click(p, "Close");
  assert.equal(await label(p, "Recap").inputValue(), "Keep me");
});

test("leaving a slow template request cancels the preview", async (t) => {
  const p = await screen(t);
  await p.route(listing, (route) => route.fulfill({ json: files }));
  let finish;
  const wait = new Promise((resolve) => {
    finish = resolve;
  });
  await p.route(raw + "*", async (route) => {
    await wait;
    await route.fulfill({ body: await readFile("docs/examples/Covalon.template.json") });
  });
  await click(p, "Files");
  await click(p, "Browse curated templates");
  const loading = p.waitForRequest(raw + "*");
  await click(p, "Preview Covalon");
  await loading;
  const stopped = p.waitForEvent("requestfailed", { predicate: (r) => r.url().startsWith(raw) });
  await click(p, "Back");
  finish();
  await stopped;
  await button(p, "Import template or session").waitFor();
  assert.equal(await button(p, "Import copy").count(), 0);
});
