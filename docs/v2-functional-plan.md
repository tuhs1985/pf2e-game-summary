# Game Summary v2 — functional plan

**Proposed direction for review** · Keep v1 available as released. A game organizer designs a reusable form and decides exactly what the group receives. Anyone with the template can fill it out on a phone or desktop without learning how to build one.

## What someone does after a game

1. Open the last used template. On first use, offer **Golarion Globetrotters**, **Simple recap**, **Start blank**, and **Import template**. Show a sample post for each starter.
2. Choose **New session** or **Resume draft**. A new session can reuse the campaign name and roster when requested. Clear attendance, rewards and narrative by default.
3. Fill out the form. Keep required sections visible. Collapse optional details and show a count for any that contain data. Empty lists start with a compact button such as **+ Add clue**.
4. Choose **Generate Summary**. Point to the first incomplete required field and expand its section if needed. Ignore entirely blank optional rows. Flag partially filled rows so nothing disappears silently.
5. Show the generated text, attempt to copy it and report whether copying worked. Keep **Copy summary** and selectable text available. If the form changes, mark the result out of date and offer **Regenerate** before copying again.

## How someone makes a template

For example, a mystery game organizer duplicates **Simple recap**, renames **Players** to **Investigators**, adds a repeating **Clues** list, and adds a **GM notes** field marked private. They test the result with sample data, save it as **Friday Mystery**, and send the empty template to a second GM.

| Form entry | What the group receives |
| --- | --- |
| Session title — The Empty Ferry | **The Empty Ferry** |
| Investigators — Jo playing Ellis, Sam playing Noor | Ellis and Noor |
| Recap — We followed the ferryman's trail. | We followed the ferryman's trail. |
| Clue — Brass key, found at Pier 4 | • Brass key — Pier 4 |
| Clue — Torn ticket, location unknown and left blank | • Torn ticket |
| GM notes — The ferryman is alive. | Omitted entirely |

The organizer chooses to show character names only. The location separator appears only when a location is present. There are no built-in requirements for XP, loot, players, Discord mentions or even a session title in a custom template.

### Build the form

- **Add section** gives a heading, optional help text and an initial open or collapsed state. **Add field** offers short text, paragraphs, numbers, dates, toggles, single or multiple choices, links and mentions. Add static instructions or reminders anywhere.
- **Add list** creates a repeatable group of fields. Start from people, items, awards or a blank row. Allow another list inside a row for cases like encounter bonuses. Let the author name the add button.
- Every field has an editable label, example, default, required setting and output visibility. Choice lists support groups, icons, custom names and different displayed and printed values. Reuse a choice list across sections.
- **Rules** uses plain selections such as “Show Guild name when Ribbon is Guild.” Hidden values survive toggling but stay out of validation, totals and output. Prevent circular rules. Warn before removing a field used by another rule or layout.
- **Calculate** supports counts, sums, per-row arithmetic, subtotals, division among participants and rounding. Pick fields by name. Show the calculation with sample numbers. Flag a zero divisor instead of producing an invalid total.
- **Move**, **Duplicate**, **Delete** and **Undo** work on sections and fields. Provide up/down buttons and a destination picker alongside optional drag handles. Renaming or moving a field preserves its values and rules.

### Linked List

Loot can contain a statement, named links, or both. Keep the statement when the final item is removed. Allow a custom heading emoji, statement label and placeholder, item and URL labels, add button text, optional quantities, required or optional links, and bulleted, numbered or plain output. Suppress Discord link previews by default.

### Calculated List

Each main entry has a description, an amount and its own optional bonuses or deductions. Show totals immediately while editing. Generate the message only on request. Authors choose labels, units, whole or decimal values, permitted adjustments, entry subtotals, grand total and Discord diff formatting. The XP example awards 80 XP plus 20 for a creative solution and 120 for another encounter, totaling 220 XP.

### Choice + quantity

Template authors define a dropdown with editable choices, optional groups, emoji codes and an optional name prompt per choice. Each session row has a dropdown, a positive whole quantity starting at 1 and a red ×. Repeat rows as needed. The Globetrotters template uses this for ribbons, including named guilds. Other games can define their own awards or items.

### Players

Each Players row requires a name and a numeric Discord user ID. Preserve every digit as text. Generate a mention such as `<@123456789012345678> as Liora` and flag missing or invalid IDs before copying. Use a plain list for games that only need names.

### Design the message

Generate a useful default message from the form order. Let the author open **Message layout** to change it independently. They can place headings, text, emoji, field values, lists, totals, line breaks and dividers in any order. Insert values from a picker. Repeated rows have their own line format and separator. Suppress empty headings and orphan punctuation.

Offer Discord Markdown and plain text. Support bold, italics, bullets, named links and code blocks including the existing XP diff. Show **Try with sample data** in the editor, with separate form and message views. Preview never copies. Private fields are excluded from the message picker and any public calculations that could expose them.

## Desktop and phone

| Task | Desktop | Phone |
| --- | --- | --- |
| Enter a session | Familiar compact fieldsets with paired short fields | Single column, suitable keyboards, full-width add actions and reachable Generate button |
| Edit a template | Section outline beside the selected field's settings | Tap a section, then a field. Open settings on their own screen. Back restores scroll position |
| Check the result | Sample message beside the editor | Switch between Form and Message without losing edits |
| Reorder a row | Drag or use keyboard controls | Tap Move and choose a position |

Keep the crafting app's typography and compact styling. Reserve inset fieldsets for added entries. Give small controls enough touch area. Test at 320 CSS pixels, with the keyboard open, with enlarged text and with keyboard-only navigation. No essential action depends on hover, dragging or horizontal scrolling.

## Keeping and sharing work

- Save templates and drafts locally when storage is available. Show whether saving succeeded. Offer file export when storage is unavailable. Explain that a phone and desktop have separate local copies.
- **Share template** exports the structure, rules, deliberate defaults and message layout. Exclude session values, personal rosters, drafts and private notes. Show exactly what will be shared, including defaults. **Export session** is a separate action that includes the data and template version and warns about private content.
- Import into a new copy by default. Validate the file before saving, show a preview and explain incompatible versions. Templates contain data and rules only. Preserve existing drafts with the template version that created them.
- Publish V2 as an installable PWA at https://summary.tuhsrpg.com/ through GitHub Pages. Support offline use after initial caching and test file transfers on physical phones. Keep the single-file HTML build for local compatibility checks.

## Suggested delivery order and acceptance checks

1. **Reproduce the current game.** Use the same configurable building blocks for Game Information, players, queue reminder, event summary, favor, all four ribbon groups, custom Guild names, XP with bonuses and loot. Compare generated messages with saved v1 examples, including omitted sections and exact totals.
2. **Prove a different game works.** Build Friday Mystery from scratch on a phone. Generate the example above without typing formatting syntax. A first-time user should be able to add the second clue, fix a mistake and copy the result unaided.
3. **Prove the rules are reusable.** Build a salvage game with three crew, 100 credits recovered and 10 in expenses. Print 30 credits per person. Verify zero crew prompts for correction and removing a row updates the next generated result.
4. **Prove portability.** Export a blank template on desktop, import it on a phone, finish a session offline, reopen a draft, then transfer the session back. Verify private data stays out of both the public summary and the shared template. Test denied clipboard and unavailable storage.

## Scope proposed for v2

Authors control the information collected, wording, order, calculations, visibility and final message. The app handles responsive layout. This favors a guided editor over a free-position canvas and keeps ordinary session entry familiar. The proposed first release uses file sharing and local drafts. Accounts, automatic device sync, arbitrary scripts and a full game rules engine would each require a separate decision.
