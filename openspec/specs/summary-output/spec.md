# summary-output Specification

## Purpose

Turn a completed session into a deliberately generated public post with predictable formatting and clipboard behavior.

## Requirements

### Requirement: Message layout
The app SHALL default to form order and support independent ordering, field insertion, headings, emoji, static text, line breaks, dividers, emphasis, links, code blocks, totals, repeated row patterns and separators in Discord Markdown and plain text.

#### Scenario: Friday Mystery
- **WHEN** an author previews Brass key with Pier 4 and Torn ticket with no location
- **THEN** the first line reads Brass key — Pier 4 and the second ends at Torn ticket. Empty headings and separators are omitted and preview never copies.

### Requirement: Private data
The app SHALL exclude private fields and information derived from them from public layout choices, preview, generated text and copy.

#### Scenario: Indirect disclosure
- **WHEN** a public total or visibility rule depends on private GM notes
- **THEN** the layout is rejected and no public preview reveals the private value or condition.

### Requirement: Globetrotters formatting
The app SHALL preserve V1 Discord output for equivalent valid entries including player mentions, queue reminder, event text, favor, ribbon codes, XP and named loot links.

#### Scenario: XP breakdown
- **WHEN** a GM generates with two encounters and a bonus
- **THEN** the XP diff block places the signed bonus immediately below its encounter, separates encounters with a blank line and ends with the total.

#### Scenario: Known differences
- **WHEN** a valid statement is the only loot
- **THEN** the V2 post includes that statement even though V1 required an item.

### Requirement: Generate and copy
The app SHALL reveal session output on Generate Summary, attempt automatic copy, report its outcome and retain selectable output and Copy summary. Prevent copying stale results after changes.

#### Scenario: Clipboard denied
- **WHEN** the browser refuses clipboard access
- **THEN** the complete text remains selectable with a retry action and no success claim.

#### Scenario: Changed inputs
- **WHEN** a user edits a reward after generating
- **THEN** the prior summary cannot be recopied through the app until regenerated.
