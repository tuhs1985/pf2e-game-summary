## 1. Compatibility and authoring

- [x] 1.1 Check both curated templates and add regression coverage for grouping and missing output.
- [x] 1.2 Implement the line dialog, part controls, sample, visibility and single-edit Undo.
- [x] 1.3 Add a named draft action, update the guide and record the feature under Unreleased.

## 2. Verification

- [x] 2.1 Verify keyboard, touch-sized and desktop layouts, drag, cancel, saving, sharing and template reuse.
- [x] 2.2 Validate OpenSpec and run type, unit, browser, website, standalone and distribution checks.

## Local verification

- Type checking, 53 unit tests, 61 browser tests and five distribution tests passed. Both the website and single HTML builds succeeded.
- Compared 752 Markdown and plain text cases with the pre-change renderer before and after template export and import. GGS, Covalon, Friday Mystery and Salvage matched. The curated JSON files are unchanged.
- Reviewed Covalon at 375 and 930 pixels. Verified keyboard selection, drag, arrows, resizing across 829/830, focus return, Escape, one Undo, save, reload and sharing.
- Offline Edge touch emulation at 375 pixels passed drag, Apply and Undo with two timed gestures. An instantaneous synthetic drag suppressed the subsequent click in Edge. No physical phone or production deployment tested.
