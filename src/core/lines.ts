import { fieldsOf, type Block, type Template } from "./model.ts";
import { effectiveLayout } from "./references.ts";

export const isPart = (b: Block) => ["text", "field", "total"].includes(b.kind);

// A view over existing blocks. Never normalize a template just by opening it.
export function messageRows(t: Template) {
  const fields = new Map(fieldsOf(t).map((f) => [f.id, f]));
  function compatible(b: Block) {
    if (b.kind === "text") return !/[\r\n]/.test(b.text.trim());
    if (b.kind === "total") return true;
    const f = fields.get(b.source);
    return b.kind === "field" && f && !f.title && !["title", "quote", "code"].includes(f.style);
  }
  const rows: Block[][] = [];
  for (const b of effectiveLayout(t)) {
    const row = rows[rows.length - 1];
    if (
      row &&
      b.joinBefore !== undefined &&
      !b.line &&
      !b.hidden &&
      compatible(row[row.length - 1]) &&
      compatible(b)
    )
      row.push(b);
    else rows.push([b]);
  }
  return rows;
}

export function removeSources(blocks: Block[], ids: string[]) {
  const result: Block[] = [];
  let first: Block | undefined;
  for (const b of blocks) {
    if (!isPart(b) || b.joinBefore === undefined) first = b;
    if (ids.includes(b.source)) continue;
    result.push(
      first && first !== b
        ? {
            ...b,
            joinBefore: undefined,
            line: first.line,
            hidden: first.hidden,
            tight: first.tight,
          }
        : b,
    );
    first = undefined;
  }
  return result;
}
