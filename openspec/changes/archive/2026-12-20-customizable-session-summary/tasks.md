# Tasks

## 1. Compatibility and template data

- [x] 1.1 Capture V1 Discord fixtures for minimal and full posts. Confirm exact mentions, reminder, favor, ribbon codes, bonus spacing and loot against V1.
- [x] 1.2 Define versioned templates, sample values and draft snapshots. Test ID stability through reorder, duplication and rename, and ensure samples never populate a new session.
- [x] 1.3 Implement reference checks and conditional evaluation. Test cycles, missing targets, hidden values and indirect private dependencies.
- [x] 1.4 Implement named calculations and rounding. Test the 30-credit salvage split, zero crew and recalculation after removal.

## 2. Reusable field types

- [x] 2.1 Build primitive fields, reusable choices and repeatable groups. Test a clue with and without a location and a nested adjustment row.
- [x] 2.2 Add compact Players rows. Verify exact 19-digit mentions, invalid name-only IDs, focus after add and accessible removal.
- [x] 2.3 Add Choice + quantity. Test all 23 ribbons across four groups, Guild names, custom medals and invalid quantities.
- [x] 2.4 Add Calculated List controls. Verify the 220 XP example, parent deletion, disabled adjustments, decimal deductions, subtotals and units.
- [x] 2.5 Add Linked List controls. Verify statement-only loot, named links, URL validation, optional quantities, list formats and preview suppression.

## 3. Designer and Session

- [x] 3.1 Implement starter selection, blank creation and copy editing. Verify that editing a copy leaves the starter intact.
- [x] 3.2 Implement field and section settings, moves, duplication, undo and deletion warnings. Verify with keyboard and phone navigation.
- [x] 3.3 Add rule, shared choice and calculation pickers. Verify the salvage and conditional Guild examples using only visible editor controls.
- [x] 3.4 Assemble Globetrotters and Simple Recap with the same model. Verify V1 grouping, required summary, compact empty lists, optional counts and example-free sessions.
- [x] 3.5 Implement session reset, roster reuse and validation. Test blank and partial rows, first-error focus and preservation of entered data.
- [x] 3.6 Follow the documented Friday Mystery walkthrough on a physical phone in Designer and Session. Check the onscreen keyboard, zoom, action reachability, horizontal overflow and scroll restoration while editing.

## 4. Public messages

- [x] 4.1 Build layout editing, sample preview and both serializers. Verify independent order, inline formatting, conditional separators, empty headings and no preview copying.
- [x] 4.2 Test Globetrotters output against the V1 fixtures and document the statement-only loot and validation differences.
- [x] 4.3 Add generation, automatic copy, manual retry and stale-result handling. Test denied clipboard access and edits following generation.
- [x] 4.4 Verify that private markers never reach public output or clipboard through direct, calculated or conditional references.

## 5. Local work and sharing

- [x] 5.1 Persist drafts, template revisions and last selection. Test reopening after template edits and fallback to in-memory work with visible save failure.
- [x] 5.2 Implement separate template and session exports. Inspect files for deliberate defaults, roster exclusion, private content warnings and complete session recovery.
- [x] 5.3 Implement validated import previews and copy creation. Test name collisions, malformed data, unsupported versions and unsafe content without overwriting work.
- [x] 5.4 Follow the documented desktop-to-phone-to-desktop transfer and backup steps with a physical phone. Verify the native file picker, download, draft recovery and private notes after reimport.

## 6. Integration checks

- [x] 6.1 Run typecheck, production PWA build and local single-file compatibility build. Exercise the hosted PWA after caching and the local fixture offline, including file export with storage denied.
- [x] 6.2 Verify the layout in both modes at 320, 390 and 1120 CSS pixels and check the layout on a physical phone. The owner confirmed the cover and unfolded screens on 2026-12-20. See [verification notes](../../../../docs/v2-verification.md) for browser results and the phone walkthroughs confirmed in 3.6 and 5.4.
- [x] 6.3 Recreate Globetrotters with Designer and compare a generated post to the importable template. Confirm the mystery and salvage examples also work without game-specific code.
