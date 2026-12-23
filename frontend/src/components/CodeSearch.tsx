"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  FileCode2,
  Search,
  SearchX,
  TextSearch,
} from "lucide-react";
import { api, type SourceFile } from "@/lib/catalog";
import FilePath from "./FilePath";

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
  const filesById = useMemo(
    () => new Map(files.map((file) => [file.id, file])),
    [files],
  );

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
    <section className="card panel" hidden={!visible}>
      <div className="card-head">
        <h2>
          <TextSearch /> Search source
        </h2>
        <p>
          Words and identifiers in indexed source, ranked by PostgreSQL. A
          result opens its line range.
        </p>
      </div>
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
          <Search /> Search
        </button>
      </form>
      {busy && (
        <div
          className="skeleton"
          role="status"
          aria-label="Searching indexed text"
        />
      )}
      {failed && (
        <div className="notice">
          <p role="alert">Source search could not load.</p>
          <button
            type="button"
            className="button"
            onClick={() => void run(submitted)}
          >
            Retry last search
          </button>
        </div>
      )}
      {!matches && !busy && !failed && (
        <div className="empty">
          <TextSearch />
          <h3>Search {files.length.toLocaleString("en")} indexed files</h3>
          <p>
            Camel case and underscores count as separate words, so “latest
            sensor” also finds latestBySensor.
          </p>
        </div>
      )}
      {matches && !matches.length && (
        <div className="empty" role="status">
          <SearchX />
          <h3>No matching source ranges</h3>
          <p>Adjust your keywords or refresh the index.</p>
        </div>
      )}
      {matches && matches.length > 0 && (
        <>
          <p className="result-count" role="status">
            {matches.length === 40 ? "First 40" : matches.length}{" "}
            {matches.length === 1 ? "passage" : "passages"}, best match first
          </p>
          <ol className="search-results">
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
                    <FileCode2 />
                    <span>
                      <FilePath path={hit.path} />
                      <small>
                        {hit.language} · L{hit.start_line}–{hit.end_line}
                        {!current && " · Source version changed"}
                      </small>
                    </span>
                    <ArrowUpRight />
                  </button>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}
