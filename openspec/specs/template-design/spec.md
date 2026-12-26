# template-design Specification

## Purpose

Give organizers a guided editor for reusable game forms without requiring a programming language.

## Requirements

### Requirement: Starting points
The app SHALL open Simple Recap for first-time users and offer editable copies, sample previews, a blank template and file import. Globetrotters is available separately as an import file.

#### Scenario: Fresh installation
- **WHEN** a GM opens the app without stored data
- **THEN** Simple Recap and the blank template action are the only template menu choices. Importing the GGS file adds an independent editable template without session values.

#### Scenario: Independent copy
- **WHEN** a GM duplicates Simple Recap and renames it Friday Mystery
- **THEN** the starter remains unchanged and the copy can omit every game-specific field.

### Requirement: Form composition
The app SHALL let authors add, rename, reorder, move, duplicate, delete and undo edits to sections and fields. Support text, paragraphs, numbers, dates, toggles, single and multiple choices, links, mentions, instructions and repeatable groups.

#### Scenario: Create clues
- **WHEN** a GM creates a Clues list with required text, optional location and an Add clue button
- **THEN** the settings include labels, examples, defaults, help, visibility and required state, and the new row uses those settings.

#### Scenario: Preserve references
- **WHEN** a field used by a rule or message moves or changes name
- **THEN** its references still resolve and deleting it warns about affected references before confirmation.

### Requirement: Conditional fields
The app SHALL offer selectable visibility rules and shared choice sets with independent display and printed values. Reject circular references.

#### Scenario: Hidden data
- **WHEN** a previously populated dependent field becomes hidden
- **THEN** its value is retained for redisplay and excluded from validation, output and calculations while hidden.

#### Scenario: Cycle
- **WHEN** two fields depend on each other for visibility
- **THEN** saving the rule is blocked and the conflicting fields are identified.

### Requirement: Calculations by field name
The app SHALL offer counts, sums, row arithmetic, division and rounding via field pickers with sample results.

#### Scenario: Salvage split
- **WHEN** a GM divides 100 credits less 10 expenses among three crew
- **THEN** the sample shows 30 per person and updates after a row is removed.

#### Scenario: Zero crew
- **WHEN** the divisor is zero
- **THEN** the GM sees which input needs correction and no invalid result can be copied.

### Requirement: Designer save outcomes
The Designer SHALL distinguish Save template from Save and use and preserve unsaved work when persistence fails.

#### Scenario: Save and continue
- **WHEN** a user saves a template successfully
- **THEN** Designer remains open with the selected editing tab and sample values retained.

#### Scenario: Save and use
- **WHEN** a user chooses Save and use and persistence succeeds
- **THEN** the saved template opens in Session.

#### Scenario: Save fails
- **WHEN** persistence fails
- **THEN** Designer retains its draft, explains the failure and allows retry without reporting the template as saved.
