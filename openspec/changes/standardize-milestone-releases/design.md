## Context

The package files agree at 2.0.0. The last published version was 2.1.0. Use that historical baseline for the first real website update without renumbering this policy change.

## Goals / Non-Goals

Keep local builds available everywhere. Avoid publishing from branch pushes, moving tags or coupling Pages to releases.

## Decisions

Classify pending notes during development. Prepare a website version once from the highest change type, retaining dated history where available. Roll website entries into the milestone heading. Reuse the existing Vite build and distribution suite, pointing offline tests at the versioned file. Validate metadata before building. Restrict tag pushes to eligible future versions.

## Risks / Trade-offs

Humans still review classification and explicitly authorize major versions and publication. Failed builds can leave old files on disk. Publish only after a successful clean CI run.
