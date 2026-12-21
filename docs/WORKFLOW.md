# Game Summary workflow

Start with [AGENTS.md](../AGENTS.md), the current Git status and the relevant [OpenSpec requirements](../openspec/specs/). Keep substantial design and test tasks with their OpenSpec change. Write regression tests before changing behavior and check the actual results. Preserve the user’s working files and existing release history.

## Versioned releases

Maintain [Unreleased](../CHANGELOG.md#unreleased) with every user-facing change. Add one plain bullet per change directly under that heading, above any website groups. Start each with exactly one bold classification. These examples show the format.

| Example entry | Website increment |
| --- | --- |
| `- **Content** Refresh the bundled reward data.` | Patch |
| `- **Fix** Preserve drafts when a template is removed.` | Patch |
| `- **Feature** Add a new layout option.` | Minor, even with fixes or content |

Database or content changes count only when the data actually changes. Skip documentation, housekeeping, unchanged imports and redeployments. Keep those out of pending bullets. Record changes in language useful to players and GMs. Avoid private campaign data.

### Prepare one website update

1. Review all pending changes together. Run `npm run version:website -- --check` to preview. A fix or content update advances 2.1.0 to 2.1.1. A feature advances 2.1.1 to 2.2.0. Minor updates reset the patch. Never infer a major bump, including after 2.9.0.
2. Run `npm run version:website` once for the batch. Only with explicit major-version approval, use `npm run version:website -- --approved-major` instead. Add `--check` to preview that choice. This command updates the manifest, both lockfile versions and the changelog together. It creates no commit or tag. With no pending entries the command leaves files untouched.
3. Review all three files. Intermediate entries stay under Unreleased as `### Website X.Y.Z`. A milestone creates a new `## X.Y.Z` below the empty Unreleased heading, collecting all pending website groups in newest-first order. Retain the previous release sections. If the batch changes before shipping, regroup the original batch from its pre-update baseline rather than bumping twice.
4. Test and review the result. Use the [Pages procedure](../README.md#publish-to-github-pages) only with deployment approval. Intermediate versions ship through the website. A deployment never creates a GitHub release.

**Historical baseline.** The published v2.1.0 tag and the subsequent HTML refresh retained 2.0.0 in both package files. Preserve that history. The first real update uses 2.1.0 as its base. Existing v1.0.0, v2.0.0 and v2.1.0 remain published and cannot be recreated through this workflow.

### Release a milestone

- Only X.5.0 and X.0.0 starting at **2.5.0** qualify. Examples include 3.0.0, 3.5.0 and 4.0.0. Publication requires explicit approval even if the version is eligible. Never move a tag or overwrite an existing release.
- With Node.js 24 run `npm ci`, `npm test`, `npm run test:browser` and `npm run build`. Run `npm run release:prepare -- v2.5.0` with the intended tag. It validates package and lock versions, the tag and the newest changelog section before rebuilding. Inspect `dist-single/v2.5.0/notes.md` and the versioned HTML. Never reuse stale output after failure.
- Verify the exact attachment from disk. Replace the example version throughout. Edge is the local default. The workflow uses Chrome.

```powershell
$env:RELEASE_HTML = "dist-single/v2.5.0/Game-Summary-v2.5.0.html"
try { npm run test:dist } finally { Remove-Item Env:RELEASE_HTML }
```

- After separate approval to commit and push, verify the reviewed commit. Only with release and tag authorization create an annotated `vX.Y.Z` tag on that commit and push that single tag. The [release workflow](../.github/workflows/release.yml) runs the checks again and publishes the notes and tested HTML. It never deploys Pages. Verify the public notes and download, then open the download offline. Investigate failures before retrying.
- For a personal offline copy at any version, use [the standalone build instructions](../README.md#build-a-standalone-html-app). This bypasses publication and creates no release.
