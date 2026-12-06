import { date } from "@/lib/catalog";
import type { SyntaxSummary as Summary } from "@/lib/syntax";
export default function SyntaxSummary({ data }: { data: Summary }) {
  const run = data.runs[0],
    m = data.metrics;
  return (
    <section className="repo-section syntax-summary">
      <h2>Source intelligence</h2>
      {run ? (
        <>
          <dl>
            {Object.entries({
              "Analyzed files": m.analyzed,
              Symbols: m.symbols,
              Classes: m.classes,
              "Functions and methods": m.functions,
              Interfaces: m.interfaces,
              Imports: m.imports,
            }).map(([label, count]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{count}</dd>
              </div>
            ))}
          </dl>
          <p>
            {m.languages.join(" · ") || "No parsed languages"} ·{" "}
            {run.unsupported} unsupported files ·{" "}
            {data.outcomes.find((o) => o.status === "syntax_error")?.files ?? 0}{" "}
            syntax errors
          </p>
          <p>
            {run.state} · {run.processed} / {run.supported} supported files
            checked · {run.reused} reused ·{" "}
            {(run.duration_ms / 1000).toFixed(2)} s
          </p>
          {data.outcomes
            .filter((o) => o.status !== "ok" && o.status !== "syntax_error")
            .map((o) => (
              <p key={o.status}>
                {o.status.replaceAll("_", " ")} · {o.files} files
              </p>
            ))}
          <p>
            Last run with all supported files analyzed ·{" "}
            {data.last_success.finished_at
              ? date(data.last_success.finished_at)
              : "None recorded"}
          </p>
        </>
      ) : (
        <p>
          Refresh the index to analyze Python, JavaScript and TypeScript files.
        </p>
      )}
    </section>
  );
}
