# local-portability Specification

## Purpose

Preserve a GM’s work offline and let groups transfer templates safely between independent devices.

## Requirements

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

### Requirement: Hosted PWA and offline use
Game Summary SHALL remain an installable progressive web app at https://summary.tuhsrpg.com/ through GitHub Pages, supporting offline use after initial caching. Local standalone HTML builds SHALL remain available at every version. Each new GitHub release SHALL include release notes and tested standalone HTML and SHALL be limited to X.5.0 and X.0.0 milestones starting with 2.5.0. Existing releases remain intact.

#### Scenario: First visit
- **WHEN** a user opens the hosted app online in a compatible browser
- **THEN** the app loads, provides an installable web manifest and caches the files needed for offline use.

#### Scenario: Offline return
- **WHEN** a user reopens the cached app without a network connection
- **THEN** they can use Designer, fill a session, generate text and export files without a server connection.

#### Scenario: Intermediate update
- **WHEN** a website update is not a milestone
- **THEN** users can use the website and build local HTML without a new GitHub release.

#### Scenario: Milestone download
- **WHEN** an approved milestone is released
- **THEN** the attached HTML opens directly offline and the notes include the accumulated website changes.

### Requirement: Curated templates

Game Summary SHALL offer a user-initiated catalog of template files from the repository’s public `templates/` folder on main. It SHALL validate the selected template and require confirmation before creating an independent copy. It SHALL NOT upload local session data, install templates automatically or import sessions through this catalog.

#### Scenario: Preview and confirm
- **WHEN** a user selects a curated template
- **THEN** the app shows its name, revision and structure and creates a local copy only after confirmation, retaining previous drafts and templates.

#### Scenario: Unavailable or invalid content
- **WHEN** the catalog cannot load or the selection fails validation
- **THEN** the user can retry or return to local file import with their work unchanged.

#### Scenario: Offline use
- **WHEN** a saved copy is reopened offline
- **THEN** the app can use it without requesting GitHub access.
