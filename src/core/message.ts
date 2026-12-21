import { evaluate, subtotal, sumRows, validId, validUrl } from "./evaluate.ts";
import { effectiveLayout } from "./references.ts";
import {
  fieldsOf,
  isList,
  type Answers,
  type Field,
  type Template,
  type Row,
  type Draft,
} from "./model.ts";

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const neutral = (s: string) => s.replace(/@(everyone|here)|<@/gi, (m) => m.replace("@", "@\u200b"));
const fence = "```";
export function withUnit(f: Field, n: string) {
  return [n, f.unit.trim()].filter(Boolean).join(" ");
}
export function message(
  t: Template,
  values: Answers,
  format: Draft["format"] = "discord",
  evaluation = evaluate(t, values),
) {
  const { active, problems } = evaluation;
  if (problems.length) throw Error(problems[0]);
  const discord = format === "discord";
  const escape = (s: string) =>
    discord
      ? neutral(s)
          .replace(/[\\`*_~|[\]]/g, "\\$&")
          .replace(/^(\s*[>#-])(?=\s)/gm, "\\$1")
      : s;
  const literal = (s: string) => escape(clean(s));
  const bold = (s: string) => (discord && s ? "**" + s + "**" : s);
  const italic = (s: string) => (discord && s ? "*" + s + "*" : s);
  const title = (s: string) => (discord ? "# " + bold(s) : s);
  const code = (s: string, lang = "") =>
    discord ? fence + lang + "\n" + neutral(s).replaceAll(fence, "``\u200b`") + "\n" + fence : s;
  const tagged = (f: Field, s: string) =>
    [neutral(f.emoji), bold(s), neutral(f.emoji)].filter(Boolean).join(" ");
  const mention = (v: string) =>
    validId(v) ? (discord ? "<@" + v.trim() + ">" : "@" + v.trim()) : "";
  function link(v: string, name: string, suppress: boolean) {
    if (!validUrl(v)) return name;
    const url = neutral(v.trim()).replaceAll("(", "%28").replaceAll(")", "%29");
    if (!discord) return name ? name + " (" + url + ")" : url;
    const printed = suppress ? "<" + url + ">" : url;
    return name ? "[" + name + "](" + printed + ")" : printed;
  }
  function choice(set: string, id: string, custom?: string) {
    const o = t.choices.find((c) => c.id === set)?.options.find((c) => c.id === id);
    if (!o) return "";
    return [
      neutral(o.icon),
      literal(o.prompt && custom !== undefined ? custom : o.print || o.label),
    ]
      .filter(Boolean)
      .join(" ");
  }
  function scalar(kind: string, v: string, set: string, suppress = true) {
    if (!v.trim()) return "";
    if (kind === "link") return link(v, "", suppress);
    if (kind === "mention") return mention(v);
    if (kind === "choice") return choice(set, v);
    if (kind === "paragraph") return escape(v.trim());
    return literal(v);
  }
  function item(f: Field, r: Row) {
    switch (f.kind) {
      case "players":
        return [mention(r.value), italic(literal(r.name))].filter(Boolean).join(" as ");
      case "awards":
        return [literal(r.qty), choice(f.setId, r.choice, r.name)].filter(Boolean).join(" ");
      case "links":
        return (
          link(r.value, literal(r.name), f.suppress) + (f.quantity ? " × " + literal(r.qty) : "")
        );
      case "group": {
        const cells = f.columns.map((c) => {
          const v = r.cells[c.id] || "";
          return c.kind === "toggle" ? (v ? literal(c.label) : "") : scalar(c.kind, v, c.setId);
        });
        if (f.badge) cells[0] = tagged(f, cells[0] || literal(f.fallback || f.label));
        return [
          cells.filter(Boolean).join(neutral(f.separator)),
          ...r.extras.map((x) => "  • " + literal(x.name)),
        ]
          .filter(Boolean)
          .join("\n");
      }
      case "calculated": {
        const fmt = (s: string) => (f.diff ? clean(s) : literal(s));
        const parts = [fmt(r.name + " " + withUnit(f, r.value))];
        for (const x of r.extras) {
          const sign = x.negative ? "-" : "+";
          parts.push(sign + " " + fmt(x.name + " " + sign + withUnit(f, x.value)));
        }
        if (f.subtotals) parts.push("(subtotal " + fmt(withUnit(f, subtotal(r).toFixed())) + ")");
        return parts.join("\n");
      }
      default:
        return "";
    }
  }

  function fieldText(f: Field, onlyTotal: boolean) {
    const a = active[f.id];
    if (!a || f.private || f.style === "hidden") return "";
    const label = literal(f.printLabel || f.label);
    let value = "";
    if (isList(f.kind)) {
      const total = withUnit(f, sumRows(a.rows).toFixed());
      if (onlyTotal) {
        const amount = a.rows.length
          ? literal(total)
          : f.showEmpty
            ? literal(f.emptyText ?? "")
            : "";
        return amount ? label + " — " + amount : f.showEmpty ? label : "";
      }
      const lines = a.rows
        .map((r) => item(f, r))
        .filter(Boolean)
        .map(
          (line, i) =>
            (f.listFormat === "bullets" ? "- " : f.listFormat === "numbered" ? i + 1 + ". " : "") +
            line,
        );
      if (f.kind === "calculated" && f.total && lines.length)
        lines.push("(total " + (f.diff ? clean(total) : literal(total)) + ")");
      // Keep child entries attached to their parent when a custom row spans lines.
      const inline =
        f.listFormat === "inline" &&
        (f.kind === "players" || f.kind === "group") &&
        lines.every((line) => !line.includes("\n"));
      let body = lines.join(inline ? ", " : f.kind === "calculated" ? "\n\n" : "\n");
      if (f.diff && body) body = code(body, "diff");
      value = [literal(a.text), body].filter(Boolean).join("\n");
    } else if (f.kind === "toggle") value = a.text ? label : "";
    else if (f.kind === "multi")
      value = a.selected
        .map((id) => choice(f.setId, id))
        .filter(Boolean)
        .join(", ");
    else if (f.kind === "instruction") value = escape(f.help || f.label);
    else if (f.kind === "formula") value = a.text ? literal(withUnit(f, a.text)) : "";
    else
      value = scalar(
        f.kind,
        a.text || (f.showEmpty === false ? "" : f.fallback),
        f.setId,
        f.suppress,
      );
    // Show empty fields only in the post. Never turn placeholder text into a
    // session answer, a mention, a link, or a value used by rules and totals.
    if (!value && f.showEmpty) {
      value = literal(f.kind === "text" ? f.fallback : (f.emptyText ?? ""));
      if (!value) return tagged(f, label);
    }
    if (!value) return "";
    const before = escape(f.beforeText ?? "");
    const after = escape(f.afterText ?? "");
    // Keep code fences on separate lines in calculated lists.
    value =
      discord && f.diff && isList(f.kind)
        ? [before, value, after].filter(Boolean).join("\n")
        : before + value + after;
    switch (f.style) {
      case "title":
        return bold(value);
      case "body":
      case "quote":
        return value;
      case "bold":
        return bold(value);
      case "italic":
        return italic(value);
      case "code":
        return code(value);
      default:
        return tagged(f, label) + (isList(f.kind) ? (f.diff ? "\n\n" : "\n") : " — ") + value;
    }
  }
  const fields = new Map(fieldsOf(t).map((f) => [f.id, f]));
  let result = "",
    pending: string[] = [],
    pendingBreak = false;
  let referencesFields = false,
    hasValues = false;
  function append(s: string, tight: boolean) {
    if (result) result += tight && !pendingBreak ? "\n" : "\n\n";
    result += s;
    pendingBreak = false;
  }
  let canJoin = false;
  for (const b of effectiveLayout(t)) {
    // An empty first field still starts a new row. Empty middle fields are skipped.
    const joinable = b.kind === "field" || b.kind === "total" || b.kind === "text";
    if (!joinable || b.joinBefore === undefined) canJoin = false;
    if (b.kind === "break") {
      pendingBreak = true;
      continue;
    }
    if (b.kind === "divider") {
      if ((result || pending.length) && !pending.includes("---")) pending.push("---");
      continue;
    }
    if (b.kind === "heading") {
      if (b.text.trim())
        pending = [...pending.filter((p) => p === "---" && !!result), title(literal(b.text))];
      continue;
    }
    const fieldBlock = b.kind === "field" || b.kind === "total";
    referencesFields ||= fieldBlock;
    const f = fields.get(b.source);
    let value = fieldBlock
      ? f
        ? fieldText(f, b.kind === "total")
        : ""
      : b.kind === "code"
        ? code(b.text.trim())
        : escape(b.text.trim());
    if (!value) continue;
    hasValues ||= fieldBlock;
    const emphasize =
      b.emphasis === "bold" ? bold : b.emphasis === "italic" ? italic : (s: string) => s;
    if (discord && fieldBlock && f?.kind === "paragraph" && f.style === "quote") {
      // Prefix each line separately so later fields stay outside the quote.
      value = value
        .split(/\r\n?|\n/)
        .map((line) => "> " + emphasize(line))
        .join("\n");
    } else value = emphasize(value);
    const isTitle =
      b.kind === "field" &&
      f &&
      (f.style === "title" || (f.title && f.style !== "quote" && f.style !== "code"));
    if (discord && isTitle) value = "# " + value;
    for (const prefix of pending) append(prefix, false);
    pending = [];
    const singleLine =
      joinable &&
      !isTitle &&
      !/[\r\n]/.test(value) &&
      !(fieldBlock && f && ["quote", "code"].includes(f.style));
    if (singleLine && canJoin && b.joinBefore !== undefined) {
      result += neutral(b.joinBefore) + value;
    } else append(value, b.tight);
    canJoin = singleLine;
  }
  return referencesFields && !hasValues ? "" : result;
}
