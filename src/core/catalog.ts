import { limitBytes, openFile } from "./files.ts";

const repository = "tuhs1985/pf2e-game-summary";
export const catalogFolder = `https://github.com/${repository}/tree/main/templates`;
const listing = `https://api.github.com/repos/${repository}/contents/templates?ref=main`;
const filename = /^[^./\\\s][^/\\]*\.template\.json$/;

export function catalogNames(entries: unknown): string[] {
  if (!Array.isArray(entries)) throw Error("Unexpected GitHub folder response.");
  return entries
    .filter(
      (entry) =>
        entry?.type === "file" &&
        typeof entry.name === "string" &&
        filename.test(entry.name) &&
        entry.size > 0 &&
        entry.size <= limitBytes,
    )
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

export function templateUrl(name: string) {
  if (!filename.test(name)) throw Error("Invalid template filename.");
  return `https://raw.githubusercontent.com/${repository}/main/templates/${encodeURIComponent(name)}`;
}

export function curatedTemplate(text: string) {
  const data = openFile(text);
  if (data.kind !== "template") throw Error("Only templates are allowed in the catalog.");
  return data;
}

async function download(url: string, signal: AbortSignal) {
  const response = await fetch(url, {
    signal,
    credentials: "omit",
    cache: "no-cache",
    referrerPolicy: "no-referrer",
    redirect: "error",
  });
  if (response.status === 403 || response.status === 429)
    throw Error("GitHub is limiting requests. Try again later or use a local file.");
  if (!response.ok || !response.body)
    throw Error("Could not load from GitHub. Try again or import a local file.");
  // GitHub's listing may be stale. Limit the actual response as well.
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) return text + decoder.decode();
    bytes += value.byteLength;
    if (bytes > limitBytes) {
      await reader.cancel();
      throw Error("Files must be 8 MB or smaller.");
    }
    text += decoder.decode(value, { stream: true });
  }
}

export async function listTemplates(signal: AbortSignal) {
  return catalogNames(JSON.parse(await download(listing, signal)));
}

export async function loadTemplate(name: string, signal: AbortSignal) {
  return curatedTemplate(await download(templateUrl(name), signal));
}
