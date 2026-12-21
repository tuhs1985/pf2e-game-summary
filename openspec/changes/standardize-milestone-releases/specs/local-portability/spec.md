## MODIFIED Requirements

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
