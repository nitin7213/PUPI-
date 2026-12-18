import type { ReactNode } from "react";

/**
 * A deliberately small text format for policies, written in /admin:
 *   ## Heading        ### Smaller heading
 *   - list item       (blank line between paragraphs)
 *   **bold**          [link text](https://example.com)
 * Rendered as React elements, so typed text can never inject HTML.
 */
type Block = { kind: "h2" | "h3" | "p"; text: string } | { kind: "ul"; items: string[] };

function blocks(src: string): Block[] {
  const out: Block[] = [];
  for (const chunk of src.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.every((l) => /^[-*] /.test(l))) out.push({ kind: "ul", items: lines.map((l) => l.slice(2)) });
    else if (lines[0].startsWith("### ")) out.push({ kind: "h3", text: lines.join(" ").slice(4) });
    else if (lines[0].startsWith("## ")) out.push({ kind: "h2", text: lines.join(" ").slice(3) });
    else out.push({ kind: "p", text: lines.join(" ") });
  }
  return out;
}

const safeHref = (url: string) => (/^(https?:|mailto:|tel:|\/)/i.test(url) ? url : "#");

function inline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1] !== undefined) parts.push(<strong key={m.index}>{m[1]}</strong>);
    else
      parts.push(
        <a key={m.index} href={safeHref(m[3])} className="underline underline-offset-4">
          {m[2]}
        </a>,
      );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export function Markdown({ source }: { source: string }) {
  return (
    <div className="space-y-5 text-lg leading-relaxed">
      {blocks(source).map((b, i) => {
        if (b.kind === "h2") return <h2 key={i} className="pt-4 text-2xl font-bold tracking-tight">{inline(b.text)}</h2>;
        if (b.kind === "h3") return <h3 key={i} className="pt-2 text-xl font-bold tracking-tight">{inline(b.text)}</h3>;
        if (b.kind === "ul")
          return (
            <ul key={i} className="list-disc space-y-2 pl-6">
              {b.items.map((item, j) => <li key={j}>{inline(item)}</li>)}
            </ul>
          );
        return <p key={i}>{inline(b.text)}</p>;
      })}
    </div>
  );
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The same format as HTML, for Shopify's own policy pages (shown at checkout). */
export function markdownToHtml(src: string): string {
  const inlineHtml = (t: string) =>
    esc(t)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, url) => `<a href="${safeHref(url)}">${label}</a>`);
  return blocks(src)
    .map((b) =>
      b.kind === "ul"
        ? `<ul>${b.items.map((i) => `<li>${inlineHtml(i)}</li>`).join("")}</ul>`
        : `<${b.kind}>${inlineHtml(b.text)}</${b.kind}>`,
    )
    .join("\n");
}
