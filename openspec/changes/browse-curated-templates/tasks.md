## 1. Curated template imports

- [x] 1.1 Test safe listing, preview, cancellation, name collisions and unavailable sources.
- [x] 1.2 Integrate online browsing with Files and the existing copy flow.
- [x] 1.3 Document curation and offline behavior and record the feature in Unreleased.
- [x] 1.4 Verify public catalog access, mobile and desktop behavior, builds and offline use.

## Local verification

Both builds, 47 unit tests, 41 browser tests and 5 distribution tests passed. Tests simulated the new folder endpoint. In an isolated phone profile, the standalone file also imported both live GitHub files using a test-only redirect to the existing docs/examples folder. The curated copies matched those local examples byte for byte.

After authorized publication, verify that the actual main branch templates folder lists only Covalon and GGS in the hosted app. No live catalog deployment was performed here.
