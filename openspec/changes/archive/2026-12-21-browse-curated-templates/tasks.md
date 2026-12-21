## 1. Curated template imports

- [x] 1.1 Test safe listing, preview, cancellation, name collisions and unavailable sources.
- [x] 1.2 Integrate online browsing with Files and the existing copy flow.
- [x] 1.3 Document curation and offline behavior and record the feature in Unreleased.
- [x] 1.4 Verify public catalog access, mobile and desktop behavior, builds and offline use.

## Local verification

Both builds, 47 unit tests, 41 browser tests and 5 distribution tests passed. Tests simulated the new folder endpoint. In an isolated phone profile, the standalone file also imported both live GitHub files using a test-only redirect to the existing docs/examples folder. The curated copies matched those local examples byte for byte.

## Live verification

On 2026-12-21, the hosted 2.2.1 app listed only Covalon and GGS from the public templates folder on main. The catalog and both files returned HTTP 200. In a fresh browser profile, Covalon imported at 390 CSS pixels and GGS at 1120 CSS pixels after preview and confirmation. GGS generated a summary. Both copies retained their entered values after an offline reload from the service worker.
