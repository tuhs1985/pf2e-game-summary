## Implementation

- [x] 1. Add grip reordering and preserve keyboard arrows.
- [x] 2. Clarify save actions, preserve Designer state and handle failed persistence.
- [x] 3. Add field help, instructions and the approved shared guide.
- [x] 4. Verify pointer, responsive, persistence and build regressions.

## Verification

Type checking, 47 unit tests, 54 browser tests, both builds and 5 distribution tests passed. Six strict OpenSpec checks passed. Native touch and pen input, mouse dragging, cancellation, lost capture, same-list boundaries, one-step Undo, focus restoration, first/last moves, custom columns, edge scrolling, save failure/retry and retained sample values were exercised.

Reviewed local screenshots at 375px and 930px in dist-single/qa/shared-designer. Captures and build outputs remain ignored. No physical-device testing was performed for this change.
