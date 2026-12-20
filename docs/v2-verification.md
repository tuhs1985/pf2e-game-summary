# Game Summary V2 verification

The [live app](https://summary.tuhsrpg.com/) implements the [customizable-session-summary change](../openspec/changes/archive/2026-12-20-customizable-session-summary/tasks.md). The [user guide](v2-guide.md) includes example templates and the transfer steps.

## Browser checks

Testing used isolated headless Microsoft Edge and Playwright WebKit profiles on Windows. The narrow profiles use touch input. The production transfer check uses Pixel 5 and iPhone 13 device settings. The physical phone results are recorded separately below.

| Area | Evidence |
| --- | --- |
| 320, 390 and 1120 CSS pixels | Entered a session with players, Guild, XP, a bonus and a named item. Generated the post and switched to Designer. Checked both modes and settings for horizontal overflow. |
| Larger text | Increased root font size from 16 to 24 pixels. Checked input heights, settings width, page width and action reachability. Device pinch zoom remains a manual check. |
| Focus and keyboard | Used Tab, Enter and Escape to navigate settings. Moved, duplicated, deleted and restored sections and fields. Tapped settings on narrow screens. Checked that focus and scroll returned to the launch button. Checked the first invalid input and its error description. |
| Reduced visible height | Resized the viewport to 425 pixels high during editing. Saved input and accessible dialog controls are covered by browser tests. This simulates a shorter viewport only. |
| Globetrotters | Rebuilt all sections and 23 ribbon choices through the editor. Compared both generated posts character for character against the [V1 captures](../tests/v1.json), including whitespace. |
| Friday Mystery and Salvage | Used the guide to build Friday Mystery at 320 pixels, entered two clues with an optional location and a nested detail, and excluded private notes. Built the 30-credit calculation with field pickers and confirmed 45 credits after a crew member was removed. Imported both [example files](examples/). |
| Sharing and drafts | Imported a desktop template, entered a private session in a separate mobile profile, reloaded, exported it and restored it on the desktop. Checked identical public output and preserved private notes. Repeated transfers with storage denied. Checked stale tabs, collisions and older revisions. |
| Copy and privacy | Intercepted clipboard writes to check both automatic and manual copy without changing the computer clipboard. Tested denial, selectable text, stale output, private samples and rejected direct, calculated and conditional references. |
| Offline PWA and local compatibility fixture | Opened the local test HTML over `file://` with networking off. Tested the web build after its service worker activated and confirmed the offline reload came from the worker. Both supported editing, generation and export with browser storage unavailable. Also exchanged files offline with local saving enabled. |

## Physical phone checklist

- [x] **Layout (6.2)** — On 2026-12-20 the owner confirmed that Game Summary looked good on a folding phone with the device closed (cover screen) and open (inner screen). The model, OS and browser were unspecified.
- [x] **Designer and Session (3.6)** — On 2026-12-20 the owner confirmed completing the [Friday Mystery walkthrough](v2-guide.md#friday-mystery) on a physical phone.
- [x] **File transfer (5.4)** — On 2026-12-20 the owner confirmed completing the [desktop-to-phone-to-desktop transfer](v2-guide.md#back-up-and-transfer) using a session backup.

### Additional regression checks

For future mobile releases, use fictional data and record the device, browser and OS. Recheck offline launch from the home screen, typing and zoom in settings, error focus for an incomplete row, copying a full Discord ID with clipboard access allowed and denied, roster reuse and draft recovery when storage is unavailable.

See [README](../README.md#check-a-change) for the repeatable commands.
