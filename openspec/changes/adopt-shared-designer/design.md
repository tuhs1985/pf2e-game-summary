## Context

Revision 1 of docs/TUHSRPG-DESIGNER.md is approved. Existing Designer dialogs and layout remain the starting point.

## Decisions

Use a local reusable pointer component with list and row contexts. The grip captures the pointer. A six-pixel threshold separates tapping from dragging. Calculate the destination from live row bounds and commit only on a valid release in the original list. Preserve stable row IDs, focus, arrows and one parent Undo operation. Scroll the closest scrollable editor or dialog, falling back to the page.

Use the same component for sections, fields, message blocks and custom list columns. Column moves stay inside the existing field dialog draft and commit with that dialog.

Keep Undo near the heading and place the save pair in a sticky footer at the bottom of the editor. Use matching compact dimensions for Save template and Save and use. Await storage before leaving Designer or clearing edits. Save template retains the selected Designer view and sample state. Game Summary has no temporary-layout action.

## Risks

Pointer capture, nested lists, large sections and dialog scrolling need browser checks. Retain the existing arrows for all users. OS clipboard and user browser data remain untouched by tests.

## Verification

Exercise phone and desktop layouts, 829/830px transitions, pointer cancellation, both directions, first/last moves, edge scrolling, focus, Undo, save failure and retry, and offline builds.
