const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const milestone = /^(?:2\.5|(?:[3-9]|[1-9]\d+)\.[05])\.0$/;

export function packageVersion(pkg, lock) {
  if (
    !stable.test(pkg.version) ||
    lock.version !== pkg.version ||
    lock.packages?.[""]?.version !== pkg.version
  )
    throw new Error("Check the stable package version and both package-lock.json versions.");
  return pkg.version;
}

function sections(text) {
  const [intro, unreleased, ...history] = text.replace(/\r\n/g, "\n").split(/^## /m);
  if (
    !unreleased?.startsWith("Unreleased\n") ||
    history.some((entry) => entry.startsWith("Unreleased\n"))
  )
    throw new Error("Start CHANGELOG.md with a single ## Unreleased section.");
  return { intro, pending: unreleased.slice("Unreleased\n".length).trim(), history };
}

export function releasePlan(version, changelog, tag = "v" + version) {
  if (!milestone.test(version)) throw new Error("Expected a future milestone starting at 2.5.0.");
  if (tag !== "v" + version) throw new Error("Release tag must match v" + version);
  const { pending, history } = sections(changelog);
  if (pending) throw new Error("Consolidate Unreleased before preparing the milestone.");
  const [heading, ...lines] = (history[0] ?? "").split("\n");
  const notes = lines.join("\n").trim();
  if (
    heading !== version ||
    !notes.replace(/^#+ .*$/gm, "").trim() ||
    history.slice(1).some((entry) => entry.split("\n")[0] === version)
  )
    throw new Error("Expected unique, nonempty release notes for " + version + " first.");
  return { htmlName: "Game-Summary-" + tag + ".html", notes: notes + "\n" };
}

export function websitePlan(version, changelog, approvedMajor = false) {
  const { intro, pending, history } = sections(changelog);
  const changes = pending.split(/^### Website /m, 1)[0];
  const updates = pending.match(/^### Website (.+)$/m);
  const baseline = (updates?.[1] ?? history[0] ?? "").split("\n")[0];
  // The original 2.1.0 tag shipped with 2.0.0 metadata.
  const legacy = version === "2.0.0" && baseline === "2.1.0" && !updates;
  if (!stable.test(baseline) || (version !== baseline && !legacy))
    throw new Error("Website baseline does not match the package version.");
  if (!changes.trim()) return null;
  const lines = changes
    .trim()
    .split("\n")
    .filter((line) => line.trim());
  if (!lines.every((line) => /^- \*\*(Feature|Fix|Content)\*\* \S/.test(line)))
    throw new Error(
      "Classify each new line as - **Feature**, - **Fix** or - **Content** followed by a description.",
    );
  const [major, minor, patch] = baseline.split(".").map(Number);
  const feature = lines.some((line) => line.startsWith("- **Feature** "));
  const next = approvedMajor
    ? [major + 1, 0, 0]
    : feature
      ? [major, minor + 1, 0]
      : [major, minor, patch + 1];
  const target = next.join(".");
  const heading = milestone.test(target) ? "## " + target : "### Website " + target;
  // Keep previously shipped website groups and the entire release history.
  const remainder = pending.slice(changes.length);
  const body = [heading, changes.trim(), remainder].filter(Boolean).join("\n\n");
  return {
    version: target,
    changelog: intro + "## Unreleased\n\n" + body + "\n\n## " + history.join("## "),
  };
}
