import { readFile, writeFile } from "node:fs/promises";
import { packageVersion, websitePlan } from "./release-plan.mjs";

const args = process.argv.slice(2);
if (args.some((arg) => !["--approved-major", "--check"].includes(arg)))
  throw new Error("Use --check for a preview or --approved-major with explicit approval.");
const read = (path) => readFile(path, "utf8");
const pkg = JSON.parse(await read("package.json"));
const lock = JSON.parse(await read("package-lock.json"));
const plan = websitePlan(
  packageVersion(pkg, lock),
  await read("CHANGELOG.md"),
  args.includes("--approved-major"),
);
if (!plan) {
  console.log("No pending website changes.");
} else if (args.includes("--check")) {
  console.log("Proposed website version " + plan.version);
} else {
  pkg.version = lock.version = lock.packages[""].version = plan.version;
  const json = (data) => JSON.stringify(data, null, 2) + "\n";
  await writeFile("package.json", json(pkg));
  await writeFile("package-lock.json", json(lock));
  await writeFile("CHANGELOG.md", plan.changelog);
  console.log("Prepared website version " + plan.version + ". Review the three files together.");
}
