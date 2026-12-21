## 1. Release process

- [x] 1.1 Test and implement website version selection, changelog consolidation and release validation.
- [x] 1.2 Prepare versioned HTML and notes and gate publication on automated and offline tests.
- [x] 1.3 Document the workflow, history and compatibility exceptions.
- [x] 1.4 Verify eligibility, build outputs, offline behavior and OpenSpec locally without publication.

## Local verification, 2026-12-20

Compared the seven release references at Crafting commit `db8d207`. Verified 45 unit tests and 38 browser tests in Edge. The first browser run timed out adding a choice during concurrent builds. The full isolated rerun passed.

Both web and single-file builds passed. In a disposable copy, simulated feature batches prepared 2.2.0 through 2.5.0 and retained all four updates in the milestone notes. All four distribution tests passed with the versioned 2.5.0 HTML. Current metadata stayed at 2.0.0 and release preparation rejected that historical version. Strict validation passed for the change and five specs. No hosted workflow or publication was run.
