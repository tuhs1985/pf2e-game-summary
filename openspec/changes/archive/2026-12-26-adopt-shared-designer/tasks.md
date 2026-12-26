## Implementation

- [x] 1. Add grip reordering and preserve keyboard arrows.
- [x] 2. Clarify save actions, preserve Designer state and handle failed persistence.
- [x] 3. Add field help, instructions and the approved shared guide.
- [x] 4. Verify pointer, responsive, persistence and build regressions.

## Verification

Type checking, 47 unit tests, 54 browser tests, both builds and 5 distribution tests passed. Six strict OpenSpec checks passed. Native touch and pen input, mouse dragging, cancellation, lost capture, same-list boundaries, one-step Undo, focus restoration, first/last moves, custom columns, edge scrolling, save failure/retry and retained sample values were exercised.

Reviewed local screenshots at 375px and 930px in dist-single/qa/shared-designer. Captures and build outputs remain ignored. No physical-device testing was performed for this change.

## Published verification

Website 2.3.0 shipped through PR #5. Website 2.3.1 corrected the bottom save controls through PR #6, merged at cddb87d. GitHub Pages run 51910030202 succeeded for published commit d0900c2 on 2026-12-26.

Fresh browser profiles at 375px and 930px confirmed that the hosted JavaScript and CSS matched the approved build. Both save buttons were at the bottom with equal widths and matching heights of 36px or less. Touch reordering on the phone layout, mouse reordering on desktop and Undo worked. Both layouts reopened the imported template in Designer offline through the service worker without browser errors.

For the correction, all 20 focused browser tests, 47 unit tests, 5 distribution tests, type checking, both builds and 6 strict OpenSpec checks passed. Phone behavior was verified through browser automation. Physical-device testing remains unperformed.
