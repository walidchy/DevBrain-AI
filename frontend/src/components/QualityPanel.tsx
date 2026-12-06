"use client";
import { useEffect, useState } from "react";
import { api, type SourceFile } from "@/lib/catalog";

type Finding = {
  file_id: string;
  path: string;
  hash: string;
  name: string;
  start_line: number;
  end_line: number;
  rule: string;
  observed: number;
};
export default function QualityPanel({
  repo,
  files,
  open,
}: {
  repo: string;
  files: SourceFile[];
  open: (file: SourceFile, where: Finding) => void;
}) {
  const [rows, setRows] = useState<Finding[] | null>(null),
    [error, fail] = useState(false),
    [retry, reload] = useState(0);
  const [rule, filter] = useState("");
  useEffect(() => {
    let current = true;
    setRows(null);
    fail(false);
    api<Finding[]>("/" + repo + "/quality")
      .then((v) => {
        if (current) setRows(v);
      })
      .catch(() => {
        if (current) fail(true);
      });
    return () => {
      current = false;
    };
  }, [repo, retry, files]);
  const visible = rows?.filter((row) => !rule || row.rule === rule);
  return (
    <section className="repo-section architecture-panel">
      <h2>Code quality</h2>
      <p>
        Review parsed functions longer than 60 lines or with more than 6
        parameters. These are review prompts based on size and signature.
      </p>
      <div className="explorer-tools">
        <select
          aria-label="Quality rule"
          value={rule}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All rules</option>
          <option value="length">Function length</option>
          <option value="parameters">Parameter count</option>
        </select>
      </div>
      {error ? (
        <p role="alert">
          Quality evidence unavailable.{" "}
          <button className="button" onClick={() => reload((n) => n + 1)}>
            Retry
          </button>
        </p>
      ) : !visible ? (
        <p role="status">Loading quality evidence…</p>
      ) : !visible.length ? (
        <p>
          No matching findings in analyzed source. Review analysis coverage in
          Overview.
        </p>
      ) : (
        <ul className="search-results">
          {visible.map((row, i) => {
            const file = files.find(
              (f) => f.id === row.file_id && f.hash === row.hash,
            );
            return (
              <li key={i}>
                <button
                  disabled={!file}
                  onClick={() => file && open(file, row)}
                >
                  <strong>
                    {row.name} · {row.observed}{" "}
                    {row.rule === "length" ? "lines" : "parameters"}
                  </strong>
                  <small>
                    {row.path} · L{row.start_line}–{row.end_line}
                  </small>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {rows?.length === 100 && <p>Showing up to 100 findings.</p>}
    </section>
  );
}
