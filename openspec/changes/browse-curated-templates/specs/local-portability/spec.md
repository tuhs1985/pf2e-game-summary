## ADDED Requirements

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
