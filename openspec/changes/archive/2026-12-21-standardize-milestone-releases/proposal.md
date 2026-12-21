# Proposal

## Why

Game Summary already distributes an offline file, but its original PWA requirement forbids that attachment. Make future downloads predictable and testable while preserving existing releases.

## What Changes

Record each website update once. Collect notes until a half-version milestone, then validate the tag, package files, notes and standalone build before release. Leave Pages independent.

## Capabilities

### Modified Capabilities

- `local-portability` permits tested standalone downloads at release milestones.

## Impact

Release scripts, tests, workflow and documentation only. No changes to saved data, application code, existing tags or current version.
