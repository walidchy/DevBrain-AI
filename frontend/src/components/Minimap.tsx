import type { Token } from "@/lib/highlight";

const row = 3;
/** The whole file in miniature. The code beside it stays the readable copy. */
export default function Minimap({
  lines,
  range,
  go,
}: {
  lines: Token[][];
  range?: { start_line: number; end_line: number } | null;
  go: (line: number) => void;
}) {
  const shown = lines.slice(0, 1200);
  return (
    <div className="minimap" aria-hidden="true">
      <svg
        viewBox={`0 0 90 ${Math.max(1, shown.length) * row}`}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const share = (event.clientY - box.top) / box.height;
          go(Math.min(shown.length, Math.floor(share * shown.length) + 1));
        }}
      >
        {range && (
          <rect
            className="minimap-range"
            x="0"
            y={(range.start_line - 1) * row}
            width="90"
            height={(range.end_line - range.start_line + 1) * row}
          />
        )}
        {shown.map((tokens, index) => {
          let x = 4;
          return tokens.map(([text, role], n) => {
            const start = x;
            x += text.length * 0.85;
            return text.trim() && start < 90 ? (
              <rect
                key={index + "-" + n}
                className={role ? "code-" + role : undefined}
                x={start + (text.length - text.trimStart().length) * 0.85}
                y={index * row + 0.7}
                width={Math.max(0.8, text.trim().length * 0.85)}
                height={row - 1.4}
              />
            ) : null;
          });
        })}
      </svg>
    </div>
  );
}
