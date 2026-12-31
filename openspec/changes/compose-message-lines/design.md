## Context

Existing templates store a flat layout. GGS follows form order. Covalon connects Type and APL to Date using separators on the following block.

## Goals / Non-Goals

Support shared line composition without replacing the form, storage or template catalog. No spreadsheet output or cross-app file conversion.

## Decisions

- Group compatible contiguous blocks in memory. Preserve IDs and existing separators. Keep incompatible and special blocks separate.
- Keep optional line metadata on the first part and move it when reordering. Keep separators with their parts, including a temporarily leading separator.
- Reuse the message renderer for preview with a separate sample evaluation. Field labels and decorations only print with output. Existing visibility and privacy checks precede formatting.
- Apply the dialog draft as one history entry. Keep storage writes at template save.

## Risks / Trade-offs

Older strict readers can reject new optional keys. Preserve old imports, avoid migrating saved templates on load, and document the need for an updated reader for newly composed exports. Verify catalog fixtures, output and reload before shipping.
