# Game Summary V2 verification

This development build implements the [customizable-session-summary change](../openspec/changes/customizable-session-summary/tasks.md). The [user guide](v2-guide.md) includes both example templates and the transfer steps.

## Browser checks

Testing used isolated headless Microsoft Edge and Playwright WebKit profiles on Windows. The narrow profiles use touch input. The production transfer check uses Pixel 5 and iPhone 13 device settings. These profiles emulate mobile browsers. Physical phone testing remains open.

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
| Offline distribution | Opened the standalone HTML over `file://` with networking off. Tested the web build after its service worker activated and confirmed the offline reload came from the worker. Both supported editing, generation and export with browser storage unavailable. Also exchanged files offline with local saving enabled. |

## Physical phone checklist

Use the same V2 build on an iPhone and an Android phone where available. Record the device, browser, OS version, date and result for each check. Use fictional session data.

- [ ] Open [Game Summary](https://summary.tuhsrpg.com/) in the browser. Install it or add it to the home screen, let it finish caching and reopen it offline.
- [ ] Follow [Friday Mystery](v2-guide.md#friday-mystery) from Simple Recap. Open a field near the end of the form. Type with the onscreen keyboard, enlarge text, zoom, rotate and close settings. Verify the inputs and actions remain reachable and position is restored.
- [ ] Complete a session with one partial row in a collapsed group. Check error focus, correct the row, generate and paste into a private unsent text field. Check the entire Discord ID. Deny clipboard access and retry with manual selection.
- [ ] Follow [Back up and transfer](v2-guide.md#back-up-and-transfer) through the native file picker and downloads. Verify private notes travel in the session backup and stay out of the shared design and public text.
- [ ] Check relaunch, a new session with and without roster reuse, and draft recovery with storage unavailable. Record any browser limits before release.

The checks above cover the remaining device evidence for OpenSpec 3.6, 5.4 and 6.2. See [README](../README.md#check-a-change) for the repeatable commands.
