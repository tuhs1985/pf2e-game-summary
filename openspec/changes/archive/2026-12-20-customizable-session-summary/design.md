# Design — Game Summary V2

## Context

V1 keeps React state, Globetrotters defaults, XP arithmetic and Discord rendering together in `src/App.tsx`. The [mockup](../../../../docs/Game-Summary-Mockup.html) demonstrates the interaction model using disposable sample values. Its single editable state would expose live values through template sharing. See [proposal](proposal.md) for scope.

## Goals / Non-Goals

- Keep a single rendering and validation path for starter and user-authored templates. Prove it with Globetrotters, Friday Mystery and salvage examples.
- Keep the hosted PWA usable without an account. Exclude remote storage, server-side execution, drag-only editing and a separate PF2e rendering engine.

## Decisions

1. **Separate definitions and values.** A versioned template contains ordered sections, typed field definitions, reusable choices, rules and message blocks. Give fields, rows and choices stable IDs so a rename or reorder preserves references. A session holds values by ID and a snapshot of its template revision. This costs storage but lets old drafts survive incompatible edits. Designer edits a working copy with undo. Save creates a revision. Samples are separate from defaults and live drafts.
2. **Use a guided editor.** A free-position canvas makes phone layout the author's responsibility. Use the compact Crafting and Earn Income styling, shared field controls and two panes where space permits. Switch to stacked views with preserved focus and scroll position on small screens. Field definitions supply settings, validation, input rendering and message values. Players, counted choices, calculated entries and named links are reusable presets. Custom rows can include one nested list for adjustments.
3. **Evaluate rules before formatting.** Use a limited set of named operations selected in the editor. Check references and reject cycles on edit and import. Resolve visibility, active rows and totals in dependency order. Exclude disabled adjustments and hidden values. Reject public references to private data transitively, including conditional display. Use decimal arithmetic with explicit rounding, preserve IDs as strings and validate positive integer quantities. A blank row with only a default quantity counts as empty.
4. **Share one message renderer.** Render ordered blocks with conditional separators from validated public values. Use literal text, links, emphasis, mentions and code blocks with separate Discord and plain-text serializers. Escape user content for its context and allow only HTTP(S) links. Only configured mention fields produce user pings. Generate from the current draft on user action, invalidate the result on edit and expose manual copy if automatic copy fails. Preview runs with samples and no clipboard effects.
5. **Use local storage with portable JSON files.** Prefer IndexedDB transactions for revisions and drafts. Detect failures including restricted file origins and retain an in-memory copy with export. Use separate versioned template and session envelopes. Build template exports from an allowlist of definitions and deliberate public defaults. Validate imports before persistence and give imported copies fresh identities while preserving internal references. Never execute imported content.

## Risks / Trade-offs

- Formatting regressions → compare representative posts against V1 fixtures, documenting the statement-only loot improvement and stricter input checks.
- Data exposure → test template export, preview, derived values and clipboard with unique private markers. Warn before full session export.
- Mobile file viewers and browser storage vary → verify real devices and file round trips. Serve the installable PWA at https://summary.tuhsrpg.com/ and test offline use after caching.
- Large forms → keep previews out of Session entry, collapse optional details and provide keyboard and tap alternatives to dragging.

## Migration Plan

Capture V1 examples before extracting behavior. Build the template model and renderer first, then the editing and session flows. Verify the saved-file formats in the production PWA and the local single-file compatibility fixture. Use a separate V2 storage namespace. V1 has no saved template format to migrate. Keep its published HTML available for rollback and preserve V2 exports for reopening in V2. Publish V2 through GitHub Pages. Only V1 has a downloadable HTML release.
