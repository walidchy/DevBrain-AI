"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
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
  visible,
}: {
  repo: string;
  files: SourceFile[];
  open: (file: SourceFile, span: Match) => void;
  visible: boolean;
}) {
  const [matches, show] = useState<Match[] | null>(null);
  const [busy, wait] = useState(false);
  const [failed, fail] = useState(false);
  const [submitted, remember] = useState("");
  const openedResult = useRef<HTMLButtonElement>(null);
  const keywords = useRef<HTMLInputElement>(null);
  const filesById = useMemo(() => new Map(files.map((file) => [file.id, file])), [files]);

  useEffect(() => {
    if (!visible || !openedResult.current) return;
    if (openedResult.current.isConnected && !openedResult.current.disabled)
      openedResult.current.focus();
    else keywords.current?.focus();
  }, [visible]);

  async function run(params: string) {
    if (busy) return;
    remember(params);
    wait(true);
    fail(false);
    show(null);
    try {
      show(await api<Match[]>("/" + repo + "/search?" + params));
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [key, value] of values)
      if (typeof value === "string" && value.trim())
        params.set(key, value.trim());
    if (!params.has("q")) return;
    await run(params.toString());
  }
  return (
    <section className="repo-section architecture-panel" hidden={!visible}>
      <h2>Search source</h2>
      <p>
        Find words and code identifiers in indexed source. Open a result to
        verify its line range.
      </p>
      <form className="code-search" onSubmit={search}>
        <label>
          Keywords
          <input
            ref={keywords}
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
        <button type="submit" className="button primary" disabled={busy}>
          <Search size={16} />
          Search
        </button>
      </form>
      {busy && <p role="status">Searching indexed text…</p>}
      {failed && (
        <div className="notice search-notice">
          <p role="alert">Source search could not load.</p>
          <button type="button" className="button" onClick={() => void run(submitted)}>
            Retry last search
          </button>
        </div>
      )}
      {matches && !matches.length && (
        <p role="status">
          No matching source ranges. Adjust your keywords or refresh the index.
        </p>
      )}
      {matches && matches.length > 0 && (
        <ul className="search-results">
          {matches.map((hit) => {
            const file = filesById.get(hit.file_id);
            const current = file?.hash === hit.hash;
            return (
              <li key={hit.file_id + ":" + hit.start_line}>
                <button
                  type="button"
                  disabled={!current}
                  onClick={(event) => {
                    if (!file || !current) return;
                    openedResult.current = event.currentTarget;
                    open(file, hit);
                  }}
                >
                  <strong>{hit.path}</strong>
                  <small>
                    {hit.language} · L{hit.start_line}–{hit.end_line}
                    {!current && " · Source version changed"}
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
