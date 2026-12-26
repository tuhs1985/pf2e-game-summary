## ADDED Requirements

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
