## Context

Use the dedicated public templates folder on main. Keep docs/examples intact. The app already validates files and resolves name collisions.

## Goals / Non-Goals

Let a maintainer add a template without a new app build. Never auto-install, upload sessions, synchronize edits or fetch during startup.

## Decisions

Request filenames only when asked. Fetch the selected file from the fixed repository, enforce the import limit and reject sessions. Reuse the current preview and copy action. Cancel pending work on navigation. Retain the list while previewing.

## Risks / Trade-offs

Online browsing depends on GitHub availability and anonymous usage limits. Provide a retry, a direct folder link and local import. Once imported, the copy is local.
