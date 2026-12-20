# session-lists Specification

## Purpose

Provide configurable repeatable entries for common game records while preserving compact input and precise output.

## Requirements

### Requirement: Players
The app SHALL pair a required character name with a required numeric Discord user ID stored as exact digits. Provide shared headings, inline rows and an accessible red × removal button for each row.

#### Scenario: Exact mention
- **WHEN** Liora is entered with ID 1234567890123456789
- **THEN** the copied message includes <@1234567890123456789> as *Liora* with all digits intact.

#### Scenario: Invalid ID
- **WHEN** a user enters a display name in place of the ID
- **THEN** generation is blocked with instructions to copy a Discord user ID. A generic names-only list requires no IDs.

### Requirement: Choice plus quantity
The app SHALL offer editable grouped choices, icons or Discord codes, optional per-choice name prompts and a positive whole quantity defaulting to one. Keep dropdown, quantity and removal on one line.

#### Scenario: Ribbon set
- **WHEN** a GM selects Guild from the 23 Globetrotters choices grouped under Quest, Planar, Guild and Event
- **THEN** the app asks for the guild name and prints the quantity, shared :ribbon_guild: code and entered name.

#### Scenario: Different game
- **WHEN** an author replaces the choices with medals
- **THEN** only the configured medals appear and zero or fractional quantities prevent generation.

### Requirement: Calculated List
The app SHALL associate each amount with a description and its own adjustments. Configure labels, units, entry buttons, allowed bonuses and deductions, decimal support, subtotals, grand total and Discord diff formatting. Recalculate immediately.

#### Scenario: Encounter totals
- **WHEN** an 80 XP encounter gains a 20 XP bonus alongside a 120 XP encounter
- **THEN** the total is 220 XP and removing the first encounter leaves 120 XP and no orphan bonus.

#### Scenario: Adjustment settings
- **WHEN** a template allows decimal deductions and subtracts 2.5 from 100
- **THEN** the subtotal is 97.5 and disabling deductions excludes that adjustment from totals and output.

### Requirement: Linked List
The app SHALL support an independent optional statement, editable labels and placeholder, named HTTP or HTTPS links, optional link requirement and quantity, configurable add text, bullets, numbering or plain lines and default Discord preview suppression.

#### Scenario: Statement alone
- **WHEN** the last loot item is removed while Everyone receives 50 GP remains
- **THEN** the statement still appears and clearing it removes the empty section.

#### Scenario: Named link
- **WHEN** a GM adds Map with URL https://example.org/map
- **THEN** the default Discord list includes `- [Map](<https://example.org/map>)` and a malformed or missing required URL prevents copying.
