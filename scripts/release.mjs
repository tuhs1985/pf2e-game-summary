import { readFile, mkdir, copyFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { packageVersion, releasePlan } from "./release-plan.mjs";

const read = (path) => readFile(path, "utf8");
const version = packageVersion(
  JSON.parse(await read("package.json")),
  JSON.parse(await read("package-lock.json")),
);
if (process.argv.length > 3) throw new Error("Expected at most one release tag.");
const { htmlName, notes } = releasePlan(version, await read("CHANGELOG.md"), process.argv[2]);
const dir = "dist-single/v" + version;
execFileSync(process.execPath, [process.env.npm_execpath, "run", "build:single"], {
  stdio: "inherit",
});
await mkdir(dir, { recursive: true });
await copyFile("dist-single/Game-Summary.html", dir + "/" + htmlName);
await writeFile(dir + "/notes.md", notes);
console.log("Prepared " + dir + "/" + htmlName + " and notes.md");
