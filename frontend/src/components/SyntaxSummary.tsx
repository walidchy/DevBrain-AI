import { Braces } from "lucide-react";
import { ago, date } from "@/lib/catalog";
import type { SyntaxSummary as Summary } from "@/lib/syntax";
export default function SyntaxSummary({ data }: { data: Summary }) {
  const run = data.runs[0],
    m = data.metrics;
  const failures = data.outcomes.filter((o) => o.status !== "ok");
  return (
    <section className="card span-5 syntax-summary">
      <div className="card-head">
        <h2>
          <Braces /> Source intelligence
        </h2>
        {m?.languages?.length ? (
          <span className="chip">{m.languages.join(" · ")}</span>
        ) : null}
      </div>
      <div className="card-body">
        {run ? (
          <>
            <dl>
              {Object.entries({
                "Analyzed files": m.analyzed,
                Classes: m.classes,
                Interfaces: m.interfaces,
                Functions: m.functions,
                Imports: m.imports,
                Definitions: m.symbols,
              }).map(([label, count]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{count.toLocaleString("en")}</dd>
                </div>
              ))}
            </dl>
            <p>
              {run.processed} of {run.supported} supported files checked in{" "}
              {(run.duration_ms / 1000).toFixed(2)} s · {run.reused} reused ·{" "}
              {run.unsupported} without a parser
            </p>
            {failures.map((o) => (
              <p key={o.status} className="syntax-failure">
                {o.status.replaceAll("_", " ")} · {o.files}{" "}
                {o.files === 1 ? "file" : "files"}
              </p>
            ))}
            <p
              title={
                data.last_success.finished_at
                  ? date(data.last_success.finished_at)
                  : undefined
              }
            >
              Last complete run ·{" "}
              {data.last_success.finished_at
                ? ago(data.last_success.finished_at)
                : "none recorded"}
            </p>
          </>
        ) : (
          <p>
            Refresh the index to analyze Python, JavaScript and TypeScript
            files.
          </p>
        )}
      </div>
    </section>
  );
}
