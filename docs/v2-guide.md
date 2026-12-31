# Game Summary V2

Open [Game Summary](https://summary.tuhsrpg.com/) in a browser. Use **Session** for today’s game and **Designer** to change what the form collects or how the post looks. New users start with **Simple Recap**. Choose **+ Blank template** to build your own, or use **Files** to import one.

Game Summary runs as a progressive web app. Visit once while online and let the page finish caching. For a shortcut, use your browser’s **Install app** or **Add to Home Screen** option where available. Test an offline reload before heading to a game without internet.

To remove a saved custom template from this device, select it and choose **Designer → Delete template**. Confirm to return to **Simple Recap**. Filled-in sessions remain available in **Drafts**. Simple Recap is built in and cannot be deleted.

## Choose a curated template

1. While online, open **Files → Browse curated templates**. Choose **Preview** beside a name to see its sections, fields and revision.
2. Use **Back** to compare templates or **Import copy** to start a session. An existing template with the same name stays intact.
3. After the app says **Saved on this device**, the copy is available offline in that browser. **Refresh** checks the public folder again. Import an update as another copy to keep your edits.

Browsing requests the public list and selected file from GitHub. Your drafts stay on your device. If GitHub is unavailable, use **Files → Import template or session** with a file you already have.

## After a game

1. In **Session**, resume the open draft or choose **Drafts** to reopen another one. **New session** keeps the previous draft and opens a clean form. Reuse campaign information or the roster only when you want to carry it forward.
2. Fill in the fields marked with a red star. Use the add buttons for people, rewards and other lists. A red × removes one row and any adjustments under it. Open a collapsed section to see its details. The count shows how many entries or fields contain data.
3. Select **Discord Markdown** or **Plain text**, then **Generate Summary**. An incomplete entry opens at the first problem. Your other entries stay in place.
4. Check the copy status. If your browser blocks automatic copying, use **Copy summary** or select the generated text and copy it manually. Changing any value or the output format clears the old result. Generate again before posting.

The Discord counter includes Markdown, mentions and line breaks. A warning appears above [Discord’s standard 2,000-character limit](https://support.discord.com/hc/en-us/articles/360034632292-Sending-Messages). You can still generate and copy the full summary, then shorten it or split it into separate posts.

### Optional Globetrotters template

Save [GGS.template.json](examples/GGS.template.json), choose **Files → Import template or session**, select the file and choose **Import copy**. This adds Golarion Globetrotters Society to this browser. Existing populated GGS drafts remain available under **Drafts**.

- **Game Information** contains Game name, Players, Queue reminder and the required Event summary. Without a game name the title is **Game Summary**. Queue reminder and Favor open only when needed.
- Each player needs a name and the digits from Discord’s **Copy User ID**. The app keeps the digits as text. For example, `1234567890123456789` and Liora produce `<@1234567890123456789> as *Liora*`. Display names and pasted mention markup fail validation. Use a **Custom list** for a names-only game.
- To print players together, choose **Designer → Edit Players → Message formatting → List format → Inline (comma-separated)**. Choose **Save**, then **Save and use**. Each Discord mention stays beside its character name. The same option works for names-only lists in Simple Recap.
- **Rewards** includes Favor, Ribbons, XP and Loot. The GGS template includes 23 ribbon choices in Quest, Planar, Guild and Event. Guild prompts for a name such as Artisan. The quantity starts at one and must be a positive whole number.
- Add a bonus under its encounter. An 80 XP encounter, its 20 XP bonus and a second 120 XP encounter total 220 XP. Removing the first encounter also removes the bonus and leaves 120 XP.
- The [minimal and full V1 fixtures](../tests/v1.json) preserve line breaks, ribbon codes, reminder, signed bonuses, totals and named links. V2 also prints a loot statement by itself, including after the last item is removed. V1 needed an item.
- V2 skips blank rows and blocks incomplete entries before copying. The GGS template requires Event summary, complete player pairs, nonnegative whole XP amounts and HTTP or HTTPS item links. Ordinary input is treated as literal text in Markdown. Choose formatting and mention fields deliberately in Designer.

## Make a template

Open **Designer**. Choose **New** and enter a unique name to start with an empty form. A starter is protected and edits save as a new copy. **Duplicate template** makes an independent copy of any template. **Save template** keeps you in Designer. **Save and use** saves your changes and opens Session. Each revision starts with its configured defaults. Older drafts keep their own version under **Drafts**.

Drag the six-dot grip to reorder sections, fields, message lines, parts within a line and custom list columns. The blue line marks the proposed position. Release within the same list to apply it, or press Escape to cancel. Up/down arrows remain available. Undo reverses a completed move. Save actions stay available while scrolling long layouts. If saving fails, Designer keeps your edits for retry.

- Use **+ Add section**, **+ Add field** and **Edit**. The arrows move sections or fields. The duplicate button copies a section or field. Use **Section** in a field’s settings to move it between sections. **Undo** steps back through unsaved edits.
- Dropdowns start with their first choice in new sessions and new custom list rows. Set **Default value** to use a specific choice even if you reorder the list. You can clear the selection in a session.
- Leave a date’s **Default value** blank to start with today’s date on the device. New sessions and new list rows use the date when you create them. You can change or clear it. Reopening a saved draft keeps your selection.
- **Default value** goes into fresh sessions. **Preview example** and **Try form** are for testing only. Switch back with **Message**. **Preview** approximates the result, **Markdown** shows the exact characters and **Plain text** removes Discord formatting. Server emoji codes and numeric mentions are shown locally without contacting Discord.
- **Visibility rule** shows a field when another answer matches. Hiding a field keeps its value for later but excludes it from validation, totals and output until it reappears. **Private** excludes data from public posts and prevents a public calculation or condition from using it.
- **Message formatting** controls the appearance of a field. Set spacing in **Message layout**. With **Follow form order**, check **No blank line** beside a field to put it directly below the previous one. **Customize order** copies those settings into editable lines. Change spacing in **Line formatting**. **Reset to form order** restores the original field order and spacing.
- In **Message layout**, choose **+ Add line** or edit an existing line. Pick a field from its form section. Edit or clear the suggested line label. Use **+ Field** to add another value or **+ Text** for words that should always appear. Use **+ Add special block** for a heading, blank line, divider, multiline text or code.
- To combine a date and two dropdowns, edit the date line and add both fields. Under each added field’s **Formatting**, choose **Pipe** then **Slash** to get `2026-12-20 | Exploration / Forest`. Remove the separate dropdown lines if you no longer need them. Keep punctuation with its field using **Before** and **After**. Empty values drop out with their decorations. **Custom** separators keep your spaces.
- Use **Line formatting** for display, spacing and visibility. Check **Live example** with a field omitted, then **Apply** to change the draft. Cancel or Escape discards that edit. Undo reverses the entire applied edit. Use **Save template** or **Save and use** to store the design. Existing templates still open. For files exported with new line formatting, use an updated copy of Game Summary.
- Enable **Message formatting → Always show when empty** to keep a field’s heading in the post even when it has no answer. Leave **Text when empty** blank for the heading alone, or enter a value such as “None” to use the field’s normal formatting. Text fields use their existing **Fallback text**. Required fields still need an answer. Privacy and visibility rules still apply.
- In **Message formatting**, check **Title** to put the field on its own heading line. Choose **Bold**, **Italic**, **Value only** or **Label and value** under **Display as**. Unchecking **Title** keeps that formatting. Older titles open with **Bold** and **Title** selected.
- Use **Before text** and **After text** to turn a value into a sentence. Choose **Value only** and enter `The party earned ` and ` XP each.` with the spaces shown. A value of 250 produces “The party earned 250 XP each.” Empty fields skip the sentence unless you supply fallback text.
- For a paragraph, choose **Message formatting → Display as → Quote (> text)**. Discord quotes every line of that paragraph. Plain text keeps the original line breaks without the quote markers.
- On a phone, **Preview ↓** jumps to the sample. **↑ Designer** returns to the editor. Use **Save** to keep field settings or **Cancel** to return without changes.

### Friday Mystery

[Download the empty Friday Mystery template](examples/Friday-Mystery.template.json) or build it on your phone.

1. Choose **Simple Recap**, open **Designer**, press **Duplicate template**, and change **Template name** to Friday Mystery.
2. Edit Players. Set **Field label** to Investigators and **Add button text** to Add investigator. Save.
3. Choose **+ Add field** and set **Field type** to **Custom list**. Name it Clues and set **Add button text** to Add clue. Change column 1 to Clue and keep it required. Choose **+ Add column**, name it Location and leave it optional. Keep the default separator. Enable **Child entries** for optional details. Under **Message formatting**, choose **Bullets** for the list format. Save.
4. Add a **Paragraph** named GM notes. Check **Private**, then save. Press **Save and use**.
5. Enter The Empty Ferry as the title and add Ellis as an investigator. Add Brass key with location Pier 4 and a detail Under the bench. Add Torn ticket with no location. Enter a private note. Generate the summary.

The Clues section should read as follows. The second clue has no trailing separator, and the note stays off the clipboard.

```text
**Clues**
- Brass key — Pier 4
  • Under the bench
- Torn ticket
```

### Salvage

[Download the empty Salvage template](examples/Salvage.template.json) or choose **+ Blank template** and name it Salvage.

1. Add a **Custom list** called Crew and set **Add button text** to Add crew. Keep its required Name column.
2. Add two **Number** fields called Recovered and Expenses.
3. Add a **Calculation** called Per person. Select Recovered as the first source. **+ Add step** and choose **Subtract** with Expenses. **+ Add step** again and choose **Divide by** with Crew and **Count entries**. Set the unit to credits and save.
4. In **Try form**, enter 100 recovered, 10 expenses and three named crew members. The result is 30 credits each. Removing one person changes it to 45. An empty crew gives a correction message. **Save and use** opens a fresh session without the test crew.

### Other rewards

| Choose this field | To configure |
| --- | --- |
| Choice + quantity | Grouped awards, printed names, emoji codes, optional custom names and a quantity for each selection. Use **Choice settings** to customize a single option. Selecting the same choice set in another field links their options. |
| Calculated List | Descriptions and amounts with bonuses or deductions on each row. Choose units, decimals, subtotals, grand total and Discord diff formatting. |
| Linked List | An independent statement plus named items. Configure required links, quantities, labels, placeholders, list style and Discord link preview suppression. |

## Back up and transfer

Your browser keeps its own copy. There is no account or automatic sync. Other devices, browser profiles and earlier local builds can have separate storage. To move from a local V2 build to the website, export your templates and sessions from that build first. Clearing site data or using private browsing can make earlier drafts unavailable. Wait for **Saved on this device**. If the app reports a storage problem, export before closing or reloading. When two tabs conflict, export the unsaved tab before reloading it.

1. On the desktop, save your template. Choose **Files → Share template**, expand **Review file contents**, then **Download file**. This file includes the structure, rules, labels, help, public defaults and layout. Session answers, preview examples, rosters and private values stay out. Avoid putting secrets in labels, help text or public defaults.
2. Transfer the JSON file to the phone. Open V2 there, choose **Files → Import template or session**, select the JSON, review it and choose **Import copy**. A name collision creates another copy. Existing drafts remain available.
3. Fill in the phone session. When storage works, reopen it from **Drafts** or reload the app. When storage is unavailable, keep the page open until the download completes.
4. Choose **Files → Export session**. Review the privacy warning and contents, then **Download file**. This is a full backup with private notes, player IDs and the original template revision. Keep it with trusted recipients only.
5. Transfer the session JSON back to the desktop. Choose **Files → Import template or session → Import copy**. Check that your answers returned and generate the post again.

Use a separate backup for each session you want to keep. V2 accepts its own template and session JSON files up to 8 MB. Installing the web app on a second device leaves your saved data on the first device until you transfer it.
