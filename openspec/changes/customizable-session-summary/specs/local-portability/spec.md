## Purpose

Preserve a GM’s work offline and let groups transfer templates safely between independent devices.

## ADDED Requirements

### Requirement: Local drafts
The app SHALL save templates and draft values with their template revisions locally when available and expose save status.

#### Scenario: Unavailable storage
- **WHEN** saving fails
- **THEN** the form remains usable in memory, identifies unsaved changes and offers file export.

#### Scenario: Template revision
- **WHEN** a template changes after a draft was saved
- **THEN** the old draft opens with its original structure and values.

### Requirement: Separate exports
The app SHALL preview the contents of Share template including intentional defaults, rules and layout while excluding personal rosters, drafts, session values and private notes. Offer a distinct Export session with a private data warning.

#### Scenario: Share safely
- **WHEN** a GM shares a used mystery template
- **THEN** a recipient can enter clues and private notes but receives none of the prior session data.

#### Scenario: Session transfer
- **WHEN** a GM accepts the privacy warning and transfers a session to another device
- **THEN** the receiving device can restore the values and exact template revision without network access.

### Requirement: Safe import
The app SHALL validate file kind, version, structure, dependencies and allowed operations before preview and confirmation. Import into an independent copy by default.

#### Scenario: Invalid file
- **WHEN** a file contains executable instructions, invalid references or an unsupported version
- **THEN** the app explains the error and leaves existing data intact.

#### Scenario: Name collision
- **WHEN** a confirmed import matches an existing name
- **THEN** both copies remain independently usable.

### Requirement: Offline distribution
The app SHALL support a downloadable self-contained HTML build and an installable web build with offline operation after initial caching.

#### Scenario: Standalone
- **WHEN** a user opens the downloaded file in a compatible browser offline
- **THEN** they can use Designer, fill a session, generate text and export files without a server or installer.
