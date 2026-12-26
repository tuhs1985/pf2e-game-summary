## ADDED Requirements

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
