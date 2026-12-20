# Proposal — Customizable session summaries (V2)

## Why

The current composer fits Golarion Globetrotters, but changing a reward, player format or game requires editing the application. A GM should be able to build and share a reusable form on a phone, while a returning GM should be able to open it and write a recap immediately.

## What Changes

- Separate everyday Session entry from a guided Designer. Recreate the Globetrotters experience entirely with the controls available to any template author.
- Offer Simple Recap as the default, a blank form and template import, including a separate Globetrotters file. Let authors arrange sections, set defaults and visibility, and choose how data appears in the final message.
- Provide reusable Players, Choice + quantity, Calculated List and Linked List fields alongside simple fields and custom lists. Keep the compact TUHS RPG controls and use the available desktop width.
- Generate Discord Markdown or plain text on demand, attempt automatic copy, and keep an accessible fallback. Keep private GM information out of shared messages.
- Save drafts locally and move templates and sessions between devices through separate, versioned exports. Distribute V2 as an installable PWA through GitHub Pages with offline access after initial caching. Keep the single-file HTML build for local compatibility testing.

## Capabilities

### New Capabilities

- `template-design` — Author forms, rules, reusable choices and calculations.
- `session-entry` — Start, resume and validate a session across phone and desktop layouts.
- `session-lists` — Capture people, counted awards, adjusted amounts and named links.
- `summary-output` — Arrange, preview, generate and copy a public message.
- `local-portability` — Keep drafts, exchange files and run offline.

### Modified Capabilities

None. This is the project's first OpenSpec change.

## Impact

The implementation will separate the React form and formatting logic in `src/App.tsx`, extend existing styling and exercise both Vite builds. Local storage and exported files become compatibility surfaces. V1 remains available as released. Cloud accounts, automatic cross-device sync, arbitrary scripts and game rules automation are outside this change.

Review alongside the [functional plan](../../../../docs/v2-functional-plan.md) and [interactive mockup](../../../../docs/Game-Summary-Mockup.html). The mockup illustrates interactions and contains disposable examples. Production sessions start with real defaults only.
