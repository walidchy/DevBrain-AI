"use client";
import { ArrowDownLeft, ArrowUpRight, GitFork } from "lucide-react";
import { useEffect, useState } from "react";
import { api, type SourceFile } from "@/lib/catalog";

type Edge = {
  file_id: string;
  path: string;
  module: string | null;
  name: string;
  start_line: number;
  end_line: number;
  hash: string;
  state: string;
  target: string | null;
};
type Edges = { outgoing: Edge[]; incoming: Edge[]; truncated: boolean };
export default function DependencyPanel({
  repo,
  files,
  open,
}: {
  repo: string;
  files: SourceFile[];
  open: (
    file: SourceFile,
    span?: { start_line: number; end_line: number },
  ) => void;
}) {
  const [selected, choose] = useState<SourceFile | null>(null);
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Edges | null>(null),
    [error, fail] = useState(""),
    [retry, reload] = useState(0);
  const [direction, filter] = useState("both");
  useEffect(() => {
    setData(null);
    fail("");
    if (!selected) return;
    let current = true;
    api<Edges>("/" + repo + "/dependencies/" + selected.id)
      .then((v) => {
        if (current) setData(v);
      })
      .catch(() => {
        if (current) fail("Dependency evidence is unavailable.");
      });
    return () => {
      current = false;
    };
  }, [repo, selected, retry, files]);
  return (
    <section className="repo-section architecture-panel">
      <h2>File dependencies</h2>
      <p>
        Inspect direct imports and re-exports. Each edge links to the
        declaration used to infer it.
      </p>
      <div className="explorer-tools">
        <input
          aria-label="Find dependency file"
          placeholder="Find an indexed file"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Filter dependency direction"
          value={direction}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="both">Both directions</option>
          <option value="incoming">Incoming</option>
          <option value="outgoing">Outgoing</option>
        </select>
      </div>
      {query && (
        <ul className="dependency-matches">
          {files
            .filter((f) => f.path.toLowerCase().includes(query.toLowerCase()))
            .slice(0, 20)
            .map((f) => (
              <li key={f.id}>
                <button
                  onClick={() => {
                    choose(f);
                    setQuery("");
                  }}
                >
                  {f.path}
                </button>
              </li>
            ))}
        </ul>
      )}
      {selected ? (
        <div className="dependency-root">
          <GitFork size={16} />
          <strong>{selected.path}</strong>
          <button className="button" onClick={() => open(selected)}>
            Open file
          </button>
        </div>
      ) : (
        <p>Select a file by searching for its name or path.</p>
      )}
      {error ? (
        <p role="alert">
          {error}{" "}
          <button className="button" onClick={() => reload((n) => n + 1)}>
            Retry
          </button>
        </p>
      ) : selected && !data ? (
        <p role="status">Loading dependency evidence…</p>
      ) : null}
      {data && (
        <>
          <div className="dependency-columns">
            {(["incoming", "outgoing"] as const)
              .filter((key) => direction === "both" || direction === key)
              .map((key) => (
                <section key={key}>
                  <h3>
                    {key === "incoming" ? (
                      <ArrowDownLeft size={15} />
                    ) : (
                      <ArrowUpRight size={15} />
                    )}{" "}
                    {key === "incoming" ? "Incoming" : "Outgoing"}
                  </h3>
                  {!data[key].length ? (
                    <p>No {key} relationships found.</p>
                  ) : (
                    <ul>
                      {data[key].map((e, i) => {
                        const source = files.find(
                          (f) => f.id === e.file_id && f.hash === e.hash,
                        );
                        const target = files.find((f) => f.path === e.target);
                        return (
                          <li key={i}>
                            <strong>
                              {key === "incoming"
                                ? e.path
                                : (e.target ?? e.module ?? e.name)}
                            </strong>
                            <small>
                              {e.state} · {e.name}
                            </small>
                            <div>
                              {source && (
                                <button
                                  className="button compact"
                                  onClick={() => open(source, e)}
                                >
                                  L{e.start_line} evidence
                                </button>
                              )}
                              {target && key === "outgoing" && (
                                <button
                                  className="button compact"
                                  onClick={() => choose(target)}
                                >
                                  Explore target
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              ))}
          </div>
          {data.truncated && (
            <p role="status">
              Result limit reached. Open another file to inspect its direct
              relationships.
            </p>
          )}
        </>
      )}
    </section>
  );
}
