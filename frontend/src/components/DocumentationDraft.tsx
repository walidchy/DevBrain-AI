"use client";
import { useState, type ReactNode } from "react";
import { Download, FilePlus2, FileText, RefreshCw } from "lucide-react";
import type { Detection, Repository, Stats } from "@/lib/catalog";

function cell(value: string) {
  return value.replaceAll("|", "\\|").replace(/\s+/g, " ");
}
/** Shows the headings, lists and tables of the draft. Everything else is text. */
function Preview({ source }: { source: string }) {
  const blocks: ReactNode[] = [];
  const lines = source.split("\n");
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    const heading = /^(#{1,3})\s+(.*)/.exec(line);
    if (heading) {
      const Tag = (["h3", "h4", "h5"] as const)[heading[1].length - 1];
      blocks.push(<Tag key={i}>{heading[2]}</Tag>);
      i += 1;
    } else if (/^- /.test(line)) {
      const start = i;
      while (/^- /.test(lines[i] ?? "")) i += 1;
      blocks.push(
        <ul key={start}>
          {lines.slice(start, i).map((item, n) => (
            <li key={n}>{item.slice(2)}</li>
          ))}
        </ul>,
      );
    } else if (/^\|/.test(line)) {
      const start = i;
      while (/^\|/.test(lines[i] ?? "")) i += 1;
      const rows = lines
        .slice(start, i)
        .filter((row) => !/^\|[\s|:-]+\|$/.test(row))
        .map((row) =>
          row
            .slice(1, -1)
            .split(/(?<!\\)\|/)
            .map((value) => value.trim().replaceAll("\\|", "|")),
        );
      blocks.push(
        <div
          className="table-scroll"
          key={start}
          role="region"
          aria-label="Table in the draft"
          tabIndex={0}
        >
          <table>
            <thead>
              <tr>
                {rows[0]?.map((value, n) => (
                  <th key={n}>{value}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(1).map((row, n) => (
                <tr key={n}>
                  {row.map((value, m) => (
                    <td key={m}>{value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else {
      if (line.trim()) blocks.push(<p key={i}>{line}</p>);
      i += 1;
    }
  }
  return <div className="draft-preview">{blocks}</div>;
}
export default function DocumentationDraft({
  repo,
  stats,
  tech,
}: {
  repo: Repository;
  stats: Stats;
  tech: Detection[];
}) {
  const [draft, write] = useState("");
  function create() {
    const rows = tech.map(
      (fact) =>
        "| " +
        [fact.name, fact.evidence, fact.confidence].map(cell).join(" | ") +
        " |",
    );
    write(
      [
        "# " + repo.name,
        "",
        repo.description,
        "",
        "## Indexed snapshot",
        "",
        "- Branch: " + (repo.branch ?? "Unavailable"),
        "- Git revision: " + (repo.revision ?? "Unavailable"),
        "- Indexed files: " + stats.files,
        "- Indexed source lines: " + stats.source_lines,
        "",
        "## Technology evidence",
        "",
        "| Technology | Evidence path | Confidence |",
        "| --- | --- | --- |",
        ...rows,
      ].join("\n"),
    );
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([draft], { type: "text/markdown;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "devbrain-repository-draft.md";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="card panel">
      <div className="card-head">
        <h2>
          <FileText /> Documentation draft
        </h2>
        <div className="hero-actions">
          <button
            className={draft ? "button" : "button primary"}
            onClick={create}
          >
            {draft ? <RefreshCw /> : <FilePlus2 />}
            {draft ? "Rebuild from index" : "Generate overview"}
          </button>
          {draft && (
            <button className="button primary" onClick={download}>
              <Download /> Download Markdown
            </button>
          )}
        </div>
      </div>
      {draft ? (
        <div className="draft card-body">
          <label className="documentation-draft">
            Markdown draft
            <textarea
              value={draft}
              onChange={(e) => write(e.target.value)}
              rows={22}
              spellCheck={false}
            />
          </label>
          <section aria-label="Draft preview" tabIndex={0}>
            <Preview source={draft} />
          </section>
        </div>
      ) : (
        <div className="empty">
          <FileText />
          <h3>Start from what the scan found</h3>
          <p>
            Build an editable Markdown overview using the last index and its
            technology evidence.
          </p>
        </div>
      )}
    </section>
  );
}
