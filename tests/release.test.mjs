import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { releasePlan, websitePlan, packageVersion } from "../scripts/release-plan.mjs";

const log = (version, pending = "") =>
  "# History\n\n## Unreleased\n\n" +
  pending +
  "\n\n## " +
  version +
  "\n\n- Ready\n\n## 1.0.0\n\nOlder\n";

test("tag filters and release preparation agree on future milestones", () => {
  const yaml = readFileSync(".github/workflows/release.yml", "utf8");
  const tags = yaml
    .match(/tags: \[(.+)\]/)[1]
    .split(", ")
    .map((s) => s.slice(1, -1));
  const matches = (tag) =>
    tags.some((pattern) => new RegExp("^" + pattern.replaceAll(".", "\\.") + "$").test(tag));
  for (const v of ["2.5.0", "3.0.0", "3.5.0", "4.0.0", "10.5.0", "11.0.0"]) {
    const tag = "v" + v;
    assert.ok(matches(tag), tag);
    const plan = releasePlan(v, log(v).replaceAll("\n", "\r\n"), tag);
    assert.equal(plan.htmlName, "Game-Summary-" + tag + ".html");
    assert.equal(plan.notes, "- Ready\n");
  }
  for (const v of [
    "0.5.0",
    "1.0.0",
    "2.0.0",
    "2.1.0",
    "2.1.1",
    "2.4.0",
    "2.5.1",
    "2.10.0",
    "3.1.0",
    "3.0.1",
    "03.5.0",
    "3.5.0-beta",
  ]) {
    assert.equal(matches("v" + v), false, v);
    assert.throws(() => releasePlan(v, log(v), "v" + v), /milestone/);
    assert.throws(() => releasePlan(v, log(v)), /milestone/);
  }
});

test("reject mismatched tag, lock versions and missing, stale or ungrouped notes", () => {
  const v = "2.5.0";
  assert.throws(() => releasePlan(v, log(v), "v3.0.0"), /tag/);
  for (const text of [
    "",
    log("2.4.0"),
    log(v).replace("- Ready", " "),
    log(v, "- Pending"),
    log(v) + "## 2.5.0\nOld",
  ]) {
    assert.throws(() => releasePlan(v, text), /notes|Unreleased/);
  }
  const lock = (version, root) => ({ version, packages: { "": { version: root } } });
  assert.equal(packageVersion({ version: v }, lock(v, v)), v);
  for (const l of [lock(v, "2.0.0"), lock("2.0.0", v), {}]) {
    assert.throws(() => packageVersion({ version: v }, l), /lock/);
  }
});

test("website updates use one highest bump and accumulate through the milestone", () => {
  for (const type of ["Content", "Fix"]) {
    const patch = websitePlan("2.0.0", log("2.1.0", "- **" + type + "** Update"));
    assert.equal(patch.version, "2.1.1");
    assert.match(patch.changelog, /### Website 2\.1\.1/);
    assert.equal(websitePlan(patch.version, patch.changelog), null);
  }
  const pending = log(
    "2.1.0",
    "- **Content** New template\n- **Feature** New control\n- **Fix** Layout\n\n### Website 2.4.3\n\n- Older fix",
  );
  const result = websitePlan("2.4.3", pending);
  assert.equal(result.version, "2.5.0");
  const { notes } = releasePlan(result.version, result.changelog, "v2.5.0");
  assert.match(
    notes,
    /New template[\s\S]*New control[\s\S]*Layout[\s\S]*Website 2\.4\.3[\s\S]*Older fix/,
  );
  assert.ok(result.changelog.endsWith("## 1.0.0\n\nOlder\n"));
  assert.equal(websitePlan(result.version, result.changelog), null);
});

test("no bump for empty work and no implicit major version", () => {
  assert.equal(websitePlan("2.0.0", log("2.1.0")), null);
  assert.throws(() => websitePlan("2.4.0", log("2.1.0", "- **Fix** Example")), /baseline/);
  assert.throws(() => websitePlan("2.1.0", log("2.1.0", "- Untyped")), /classify/i);
  const changes = log("2.9.1", "- **Feature** New form");
  assert.equal(websitePlan("2.9.1", changes).version, "2.10.0");
  assert.equal(websitePlan("2.9.1", changes, true).version, "3.0.0");
});
