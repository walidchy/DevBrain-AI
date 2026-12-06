"use client";
import { useState } from "react";
import type { Detection, Repository, Stats } from "@/lib/catalog";

function cell(value: string) {
  return value.replaceAll("|", "\\|").replace(/\s+/g, " ");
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
    <section className="repo-section architecture-panel">
      <h2>Documentation draft</h2>
      <p>
        Build an editable Markdown overview using the last index and its
        technology evidence.
      </p>
      <div className="hero-actions">
        <button className="button" onClick={create}>
          {draft ? "Rebuild from index" : "Generate overview"}
        </button>
        {draft && (
          <button className="button primary" onClick={download}>
            Download Markdown
          </button>
        )}
      </div>
      {draft && (
        <label className="documentation-draft">
          Markdown draft
          <textarea
            value={draft}
            onChange={(e) => write(e.target.value)}
            rows={18}
          />
        </label>
      )}
    </section>
  );
}
