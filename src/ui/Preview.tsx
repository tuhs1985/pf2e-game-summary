import { Fragment, type ReactNode } from "react";

// Interpret only the small set of styles our own serializer emits. Incoming
// text stays in React text nodes. The preview never fetches or follows a URL.
const unescapeText = (s: string) => s.replace(/\\(.)/g, "$1");
function inline(line: string) {
  const parts: ReactNode[] = [];
  const token =
    /\\(.)|\*\*((?:\\.|[^*\\])+)\*\*|\*((?:\\.|[^*\\])+)\*|<@(\d+)>|\[((?:\\.|[^\]\\[])+)\]\(<?(https?:\/\/[^\s<>()]+)>?\)/gi;
  let start = 0;
  for (const m of line.matchAll(token)) {
    const [text, escaped, bold, italic, user, label, url] = m;
    const key = m.index!;
    parts.push(line.slice(start, key));
    if (escaped) parts.push(escaped);
    else if (bold) parts.push(<strong key={key}>{unescapeText(bold)}</strong>);
    else if (italic) parts.push(<em key={key}>{unescapeText(italic)}</em>);
    else if (user)
      parts.push(
        <span key={key} className="mention">
          {"@"}
          {user}
        </span>,
      );
    else
      parts.push(
        <span key={key} className="link" title={url}>
          {unescapeText(label)}
        </span>,
      );
    start = key + text.length;
  }
  return [...parts, line.slice(start)];
}

export function Preview({ content }: { content: string }) {
  const lines = content.split("\n");
  const parts: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line === "```" || line === "```diff") {
      const key = i;
      const diff = line === "```diff";
      const code = [];
      while (++i < lines.length && lines[i] !== "```") {
        const cls =
          diff && lines[i].startsWith("+ ")
            ? "good"
            : diff && lines[i].startsWith("- ")
              ? "bad"
              : "";
        code.push(
          <Fragment key={i}>
            {code.length > 0 ? "\n" : ""}
            <span className={cls}>{lines[i]}</span>
          </Fragment>,
        );
      }
      parts.push(<code key={key}>{code}</code>);
    } else if (line.startsWith("> ")) {
      const start = i;
      while (lines[i + 1]?.startsWith("> ")) i++;
      parts.push(
        <blockquote key={start}>
          {lines.slice(start, i + 1).map((row, index) => (
            <Fragment key={index}>
              {index > 0 && "\n"}
              {inline(row.slice(2))}
            </Fragment>
          ))}
        </blockquote>,
      );
    } else if (line.startsWith("# ")) parts.push(<h3 key={i}>{inline(line.slice(2))}</h3>);
    else if (line === "---") parts.push(<hr key={i} />);
    else if (line === "") parts.push(<div className="space" key={i} />);
    else parts.push(<div key={i}>{inline(line.replace(/^- /, "• "))}</div>);
  }
  return (
    <section aria-label="Message preview" className="post">
      {parts}
    </section>
  );
}
