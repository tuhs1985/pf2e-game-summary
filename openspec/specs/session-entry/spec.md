# session-entry Specification

## Purpose

Help a GM complete a session quickly on a phone or desktop using a chosen template.

## Requirements

### Requirement: Session lifecycle
The app SHALL separate Session from Designer, reopen the last template when available and offer New session or Resume draft.

#### Scenario: Fresh start
- **WHEN** a GM starts a new session after a completed game
- **THEN** attendance, narrative and rewards are clear, sample data is absent and only explicitly chosen roster and campaign information carry over.

#### Scenario: Resume
- **WHEN** a saved draft is resumed
- **THEN** the original template version and entered rows return.

### Requirement: Globetrotters form
The app SHALL support the optional Globetrotters template through standard file import and retain existing populated drafts when the built-in starter is removed.

#### Scenario: Default form
- **WHEN** the imported Globetrotters template opens
- **THEN** Game Information groups the game name and players, the required Event summary appears once and stays visible, and Rewards groups Favor, Ribbons, XP and Loot. Queue reminder and Favor details start collapsed.

### Requirement: Compact responsive controls
The app SHALL follow TUHS RPG typography, dark colors, compact buttons and fieldsets, with inset groups reserved for added entries. Keep required content visible and allow optional details to collapse with populated counts.

#### Scenario: Phone
- **WHEN** a user edits a template or session at 320 CSS pixels
- **THEN** all actions remain reachable without horizontal page scrolling, hover or dragging, empty lists have a single add action, and returning from settings restores position and input.

#### Scenario: Desktop
- **WHEN** a keyboard user opens Designer on a wide screen
- **THEN** they can move fields using buttons or a destination picker and see the sample message beside the form.

### Requirement: Responsive workspace scrolling
Session and Designer SHALL use independent scrolling regions at widths of 830 CSS pixels and above and a single scrolling page below that breakpoint.

#### Scenario: Desktop workspace
- **WHEN** the form or results overflow on a desktop
- **THEN** both panes extend to the viewport bottom beneath the shared header, and scrolling either pane leaves the other pane and the page stationary.
- **AND** the save status and GitHub link scroll with the results below the output.

#### Scenario: Expanded desktop instructions
- **WHEN** a user opens instructions after scrolling both panes
- **THEN** the panes retain their scroll positions and resize to fill the remaining height.
- **AND** the title and instructions span both panes in a header capped at 45% of the dynamic viewport height that scrolls independently when content overflows.

#### Scenario: Narrow workspace
- **WHEN** the viewport is narrower than 830 CSS pixels
- **THEN** the title, uncapped instructions, workspace controls, form, results and footer scroll together in document order without separate vertical scrollbars for the header or panes.

#### Scenario: Resizing across the breakpoint
- **WHEN** the viewport changes between the two layouts
- **THEN** the current view, entered values and generated output remain available without horizontal page scrolling.

### Requirement: Actionable validation
The app SHALL ignore blank optional rows and block generation for partial or invalid visible entries.

#### Scenario: Correct a partial row
- **WHEN** a GM generates with an incomplete row in a collapsed section
- **THEN** the app expands that section, focuses the first error, explains the missing value and preserves other entries without copying.

### Requirement: Shared Designer reordering
The Designer SHALL follow revision 1 of the shared TUHSRPG Designer conventions and provide grip-only mouse, pen and touch reordering for sections, fields, custom message blocks and custom list columns alongside accessible arrow buttons.

#### Scenario: Successful move
- **WHEN** a user drags a grip to another position in its original list and releases
- **THEN** a source highlight and insertion line identify the pending move, the order changes once on release, focus returns to the moved grip and one Undo restores the prior order.

#### Scenario: Cancel or tap
- **WHEN** a user taps a grip, drops in place or outside its list, presses Escape or loses the pointer
- **THEN** the draft order and Undo history remain unchanged.

#### Scenario: Edge scrolling
- **WHEN** a grip approaches a scrolling edge
- **THEN** the editor or dialog scrolls on desktop and the page scrolls on phones, leaving the independent preview stationary.

#### Scenario: Accessible editing
- **WHEN** a user edits a long layout
- **THEN** Undo remains near the heading, Save template and Save and use remain together at the bottom of the editor with matching compact dimensions, field help explains examples and blank behavior, and resizing preserves edits and selections.
