import type { ReactNode } from "react";
import { highlightLines } from "@/lib/highlight";
import CodeLine from "./CodeLine";

const names: Record<string, string> = {
  ts: "TypeScript",
  tsx: "TypeScript",
  typescript: "TypeScript",
  js: "JavaScript",
  javascript: "JavaScript",
  py: "Python",
  python: "Python",
  java: "Java",
  php: "PHP",
  sql: "SQL",
  json: "JSON",
  yaml: "YAML",
  css: "CSS",
  bash: "Shell",
  sh: "Shell",
};

/**
 * Prints a model's answer as React text. It understands fenced code, lists,
 * inline code, bold words and the [E1] markers that name a retrieved passage.
 */
export default function AnswerText({
  text,
  cite,
}: {
  text: string;
  cite: (marker: string) => (() => void) | undefined;
}) {
  const inline = (value: string) =>
    value.split(/(`[^`]+`|\*\*[^*]+\*\*|\[E\d+\])/g).map((part, i) => {
      if (/^`.+`$/.test(part)) return <code key={i}>{part.slice(1, -1)}</code>;
      if (/^\*\*.+\*\*$/.test(part))
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      const open = /^\[E\d+\]$/.test(part) && cite(part.slice(1, -1));
      return open ? (
        <button key={i} className="cite" onClick={open}>
          {part.slice(1, -1)}
        </button>
      ) : (
        part
      );
    });
  const blocks: ReactNode[] = [];
  text.split(/^```/m).forEach((section, index) => {
    if (index % 2) {
      const [hint, ...body] = section.split("\n");
      const lines = highlightLines(
        body.join("\n").trimEnd(),
        names[hint.trim().toLowerCase()] ?? "Text",
      );
      blocks.push(
        <pre key={"code" + index} tabIndex={0} aria-label="Code in the answer">
          {lines.map((tokens, i) => (
            <code key={i}>
              <CodeLine tokens={tokens} />
              {"\n"}
            </code>
          ))}
        </pre>,
      );
      return;
    }
    for (const [i, block] of section.split(/\n{2,}/).entries()) {
      const lines = block.split("\n").filter((line) => line.trim());
      if (!lines.length) continue;
      const key = index + "-" + i;
      if (lines.every((line) => /^\s*(?:[-*]|\d+\.)\s+/.test(line)))
        blocks.push(
          <ul key={key}>
            {lines.map((line, n) => (
              <li key={n}>
                {inline(line.replace(/^\s*(?:[-*]|\d+\.)\s+/, ""))}
              </li>
            ))}
          </ul>,
        );
      else
        blocks.push(
          <p key={key}>{inline(lines.join("\n").replace(/^#+\s*/, ""))}</p>,
        );
    }
  });
  return <div className="answer-text">{blocks}</div>;
}
