# Game Summary development

## Protected main

Follow the [branch and pull request workflow](docs/WORKFLOW.md#branches-and-pull-requests) for every change, including documentation and templates. Start from current `origin/main` on a `codex/<topic>` branch or continue the existing task branch. Preserve unrelated work. Commit and push only the task branch. Never push directly to `main`, force-push it, delete it or bypass its [ruleset](https://github.com/tuhs1985/pf2e-game-summary/rules/30090474). This applies to administrators and Codex.

Honor the scope of the user’s authorization. “Commit and push” ends at the remote task branch. Open a PR when authorized, defaulting to draft unless the user requests a ready PR or merge. Zero required reviews allows the owner to merge their own PR. Codex still needs explicit merge authorization. Keep auto-merge off. Verify the merged commit on `origin/main` before any authorized deployment or release.

## Versioning and releases

Maintain [Unreleased](CHANGELOG.md#unreleased) as user-facing work progresses, without waiting for reminders. Follow [Versioned releases](docs/WORKFLOW.md#versioned-releases) for the exact bullet format and one synchronized version update per website batch. Fixes and changed data or content are patches. Features take priority and increment the minor version. Skip docs, housekeeping and unchanged data. Require explicit approval for major changes.

Preserve prior releases. Starting at 2.5.0, only X.5.0 and X.0.0 releases may publish notes and tested HTML. Keep local HTML builds available at every version. Obtain explicit authorization before committing, pushing, tagging, publishing or deploying. Pages and GitHub Releases are independent.

## Interface work

Read the [shared TUHSRPG UI guide](docs/TUHSRPG-UI.md) and the relevant [OpenSpec requirements](openspec/specs/). Preserve the Game Summary exceptions in the guide. Check responsive changes against the navigation and portal tests in `tests/browser/`.

Follow the [shared TUHSRPG Designer conventions](docs/TUHSRPG-DESIGNER.md) when changing Designer interfaces.
