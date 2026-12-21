# Game Summary development

Maintain [Unreleased](CHANGELOG.md#unreleased) as user-facing work progresses, without waiting for reminders. Follow [Versioned releases](docs/WORKFLOW.md#versioned-releases) for the exact bullet format and one synchronized version update per website batch. Fixes and changed data or content are patches. Features take priority and increment the minor version. Skip docs, housekeeping and unchanged data. Require explicit approval for major changes.

Preserve prior releases. Starting at 2.5.0, only X.5.0 and X.0.0 releases may publish notes and tested HTML. Keep local HTML builds available at every version. Obtain explicit authorization before committing, pushing, tagging, publishing or deploying. Pages and GitHub Releases are independent.

For interface work, read the [shared TUHSRPG UI guide](docs/TUHSRPG-UI.md) and the relevant [OpenSpec requirements](openspec/specs/). Preserve the Game Summary exceptions in the guide. Check responsive changes against the navigation and portal tests in `tests/browser/`.
