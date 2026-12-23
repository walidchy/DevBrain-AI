import type { Token } from "@/lib/highlight";

export default function CodeLine({ tokens }: { tokens: Token[] }) {
  return tokens.map(([text, role], index) =>
    role ? (
      <span key={index} className={"code-" + role}>
        {text}
      </span>
    ) : (
      text
    ),
  );
}
