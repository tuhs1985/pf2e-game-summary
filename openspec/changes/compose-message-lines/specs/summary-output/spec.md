## ADDED Requirements

### Requirement: Compose a message line

The Designer SHALL edit a compatible message line in one dialog with grouped public fields, literal text, reorderable parts, labels, separators, display, spacing, visibility and a live sample. It SHALL preserve existing compatible joins, special blocks and private-field exclusions.

#### Scenario: Missing middle value

- **WHEN** a field between two populated parts is absent
- **THEN** its label, punctuation and separator are omitted and the following part retains its separator. Zero remains visible.

#### Scenario: Edit a previously joined line

- **WHEN** an author opens the Covalon Date, Type and APL line
- **THEN** its three parts appear together and cancelling leaves their IDs, spacing, order and output unchanged.

#### Scenario: Commit a draft edit

- **WHEN** an author applies several changes inside the dialog
- **THEN** focus returns to the edited line and one Undo restores the previous layout without saving the template.
