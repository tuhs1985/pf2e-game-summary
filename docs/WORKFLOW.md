# Game Summary workflow

Start with [AGENTS.md](../AGENTS.md), the current Git status and the relevant [OpenSpec requirements](../openspec/specs/). Keep substantial design and test tasks with their OpenSpec change. Write regression tests before changing behavior and check the actual results. Preserve the user’s working files and existing release history.

## Branches and pull requests

The active [Protect default branch ruleset](https://github.com/tuhs1985/pf2e-game-summary/rules/30090474) follows GitHub’s default branch, currently `main`. It requires a pull request, blocks force pushes and deletion, and has no bypass actors. The administrator account and Codex using its credentials are covered. The owner can merge their own PR with zero approving reviews. Auto-merge is disabled.

One request can authorize several steps. Carry out all authorized steps and stop at the last one covered. A documentation-only change follows the same PR path and needs no version bump.

1. **Start or resume.** Check `git status -sb`, the remote URL, current branch and any open PR for the task. Run `git fetch origin`. Continue on the existing task branch when appropriate. For a new task from a clean checkout, replace the example name below with a short description.

   ```powershell
   git switch --no-track -c codex/short-topic origin/main
   ```

   If work already exists on local `main`, preserve it by branching from the current HEAD with `git switch -c codex/short-topic`. Inspect the diff and local commits against `origin/main`. Isolate unrelated work before proceeding. Never reset or discard someone else’s changes.

2. **Commit and push.** With authorization, review the diff, run relevant checks, stage only intended paths and inspect `git diff --cached`. Verify the current branch before committing. Push with `git push -u origin codex/short-topic` and compare the remote branch SHA with local HEAD. For a rejected push, fetch and inspect the divergence. Resolve it on the task branch and rerun checks. Never weaken the ruleset to make a push succeed.
3. **Open or update the PR.** With PR authorization, use the task branch as head and `main` as base. Reuse an existing PR for that branch. Default to a draft unless ready status or merging was requested. Include a concise description, test results and gaps, version impact and any deployment steps. Return the PR URL. Pushing more commits to its head updates that PR.
4. **Merge only when authorized.** Check the PR’s base, head SHA, current diff, checks, review feedback and conflicts. Address failures and recheck any changed head before merging. Mark the PR ready if needed. Merge through GitHub using the reviewed head SHA, for example `gh pr merge 42 --merge --match-head-commit <reviewed-sha>` with the actual PR number and SHA. Never use an admin override or enable auto-merge. If blocked, report the specific blocker.
5. **Verify and hand off.** Confirm GitHub reports the PR merged. Fetch origin and verify the resulting merge or squash commit is on `origin/main` with `git merge-base --is-ancestor <merged-sha> origin/main`. For a rebase use GitHub’s resulting commit. Report the PR link, merged SHA and any work still pending. Preserve local changes and avoid unrelated branch cleanup.

If the rules appear to have changed, check the repository’s default branch and the effective rules with `gh api repos/tuhs1985/pf2e-game-summary/rules/branches/main`. Check the ruleset detail at `gh api repos/tuhs1985/pf2e-game-summary/rulesets/30090474` for an empty `bypass_actors` and `current_user_can_bypass` equal to `never`. Investigate discrepancies before proceeding.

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
4. Include the version and changelog updates in the reviewed PR. After merge, use the [Pages procedure](../README.md#publish-to-github-pages) only with deployment approval. Build from a clean checkout of the verified, approved commit on `origin/main`. The deploy script publishes generated files to `gh-pages`, outside the default-branch ruleset. Verify the Pages run and live site. A deployment never creates a GitHub release.

**Historical baseline.** The published v2.1.0 tag and the subsequent HTML refresh retained 2.0.0 in both package files. Preserve that history. The first real update uses 2.1.0 as its base. Existing v1.0.0, v2.0.0 and v2.1.0 remain published and cannot be recreated through this workflow.

### Release a milestone

- Only X.5.0 and X.0.0 starting at **2.5.0** qualify. Examples include 3.0.0, 3.5.0 and 4.0.0. Publication requires explicit approval even if the version is eligible. Never move a tag or overwrite an existing release.
- With Node.js 24 run `npm ci`, `npm test`, `npm run test:browser` and `npm run build`. Run `npm run release:prepare -- v2.5.0` with the intended tag. It validates package and lock versions, the tag and the newest changelog section before rebuilding. Inspect `dist-single/v2.5.0/notes.md` and the versioned HTML. Never reuse stale output after failure.
- Verify the exact attachment from disk. Replace the example version throughout. Edge is the local default. The workflow uses Chrome.

```powershell
$env:RELEASE_HTML = "dist-single/v2.5.0/Game-Summary-v2.5.0.html"
try { npm run test:dist } finally { Remove-Item Env:RELEASE_HTML }
```

- Follow the [PR workflow](#branches-and-pull-requests) and verify the approved merged commit on `origin/main`. Only with release and tag authorization create an annotated `vX.Y.Z` tag on that commit and push that single tag. The [release workflow](../.github/workflows/release.yml) runs the checks again and publishes the notes and tested HTML. It never deploys Pages. Verify the public notes and download, then open the download offline. Investigate failures before retrying.
- For a personal offline copy at any version, use [the standalone build instructions](../README.md#build-a-standalone-html-app). This bypasses publication and creates no release.
