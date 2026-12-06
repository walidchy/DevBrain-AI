"use client";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { api, type SourceFile } from "@/lib/catalog";

type Match = {
  file_id: string;
  path: string;
  hash: string;
  start_line: number;
  end_line: number;
  language: string;
  rank: number;
};

export default function CodeSearch({
  repo,
  files,
  open,
}: {
  repo: string;
  files: SourceFile[];
  open: (file: SourceFile, span: Match) => void;
}) {
  const [matches, show] = useState<Match[] | null>(null);
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [key, value] of values)
      if (typeof value === "string" && value.trim())
        params.set(key, value.trim());
    if (!params.has("q")) return;
    wait(true);
    fail("");
    show(null);
    try {
      show(await api<Match[]>("/" + repo + "/search?" + params));
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="repo-section architecture-panel">
      <h2>Search source</h2>
      <p>
        Find words and code identifiers in indexed source. Open a result to
        verify its line range.
      </p>
      <form className="code-search" onSubmit={search}>
        <label>
          Keywords
          <input
            required
            maxLength={180}
            name="q"
            placeholder="e.g. latest sensor"
          />
        </label>
        <label>
          Path contains
          <input maxLength={120} name="path" placeholder="All paths" />
        </label>
        <label>
          Language
          <select name="language">
            <option value="">All languages</option>
            {[...new Set(files.map((f) => f.language))].sort().map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <button className="button primary" disabled={busy}>
          <Search size={16} />
          Search
        </button>
      </form>
      {busy && <p role="status">Searching indexed text…</p>}
      {error && <p role="alert">{error}</p>}
      {matches && !matches.length && (
        <p role="status">
          No matching source ranges. Adjust your keywords or refresh the index.
        </p>
      )}
      {matches && (
        <ul className="search-results">
          {matches.map((hit) => {
            const file = files.find(
              (f) => f.id === hit.file_id && f.hash === hit.hash,
            );
            return (
              <li key={hit.file_id + ":" + hit.start_line}>
                <button
                  disabled={!file}
                  onClick={() => file && open(file, hit)}
                >
                  <strong>{hit.path}</strong>
                  <small>
                    {hit.language} · L{hit.start_line}–{hit.end_line}
                  </small>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
