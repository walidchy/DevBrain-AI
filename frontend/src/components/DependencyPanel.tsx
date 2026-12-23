"use client";
import { ArrowUpRight, Box, FileCode2, GitFork, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api, type SourceFile } from "@/lib/catalog";
import { isSource } from "@/lib/languages";
import FilePath from "./FilePath";
import Traces from "./Traces";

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
type Side = "incoming" | "outgoing";
type Neighbour = { key: string; label: string; edge: Edge; edges: Edge[] };

/** One card per neighbouring file, with every name that crosses the edge. */
function neighbours(edges: Edge[], side: Side): Neighbour[] {
  const groups = new Map<string, Neighbour>();
  for (const edge of edges) {
    const label =
      side === "incoming"
        ? edge.path
        : (edge.target ?? edge.module ?? edge.name);
    const key = label + " " + edge.state;
    const group = groups.get(key);
    if (group) group.edges.push(edge);
    else groups.set(key, { key, label, edge, edges: [edge] });
  }
  return [...groups.values()];
}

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
  // Only these languages have a parser, so only their files can have an edge.
  const suggestions = useMemo(
    () =>
      files
        .filter(
          (f) =>
            isSource(f.language) &&
            ["Python", "TypeScript", "JavaScript"].includes(f.language),
        )
        .toSorted((a, b) => b.lines - a.lines)
        .slice(0, 6),
    [files],
  );
  const matches = query
    ? files
        .filter((f) => f.path.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 20)
    : [];
  const column = (side: Side) => {
    const list = data ? neighbours(data[side], side) : [];
    return (
      <section>
        <h3>
          {side === "incoming" ? "Incoming" : "Outgoing"}
          <small>
            {side === "incoming" ? "files that import it" : "what it imports"}
          </small>
        </h3>
        {!list.length ? (
          <p>No {side} relationships found.</p>
        ) : (
          <ul>
            {list.map(({ key, label, edge, edges }) => {
              const source = files.find(
                (f) => f.id === edge.file_id && f.hash === edge.hash,
              );
              const next = files.find(
                (f) =>
                  f.path === (side === "incoming" ? edge.path : edge.target),
              );
              const lines = [
                ...new Map(edges.map((e) => [e.start_line, e])).values(),
              ];
              return (
                <li
                  key={key}
                  className="neighbour"
                  data-state={edge.state}
                  data-trace={side === "incoming" ? "in" : "out"}
                >
                  <div>
                    {next ? <FileCode2 /> : <Box />}
                    <FilePath path={label} />
                    <small>{edge.state}</small>
                  </div>
                  <p>
                    {edges
                      .map((e) => e.name)
                      .slice(0, 6)
                      .join(", ")}
                    {edges.length > 6 && " and " + (edges.length - 6) + " more"}
                  </p>
                  <div>
                    {source &&
                      lines.slice(0, 3).map((e) => (
                        <button
                          key={e.start_line}
                          className="button compact"
                          onClick={() => open(source, e)}
                        >
                          L{e.start_line} evidence
                        </button>
                      ))}
                    {next && next.id !== selected?.id && (
                      <button
                        className="button compact"
                        onClick={() => choose(next)}
                      >
                        {side === "incoming"
                          ? "Explore source"
                          : "Explore target"}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    );
  };
  return (
    <section className="card panel">
      <div className="card-head">
        <h2>
          <GitFork /> File dependencies
        </h2>
        <p>
          Direct imports and re-exports. Each edge links to the line that
          declares it.
        </p>
      </div>
      <div className="panel-tools">
        <label className="search-box">
          <Search />
          <input
            aria-label="Find dependency file"
            placeholder="Find an indexed file"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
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
          {matches.map((f) => (
            <li key={f.id}>
              <button
                onClick={() => {
                  choose(f);
                  setQuery("");
                }}
              >
                <FileCode2 />
                <FilePath path={f.path} />
              </button>
            </li>
          ))}
          {!matches.length && <li>No indexed file matches.</li>}
        </ul>
      )}
      {!selected && !query && (
        <div className="empty">
          <GitFork />
          <h3>Choose a file to trace</h3>
          <p>
            Search for a name above, or start with one of the largest parsed
            files.
          </p>
          <div className="suggestions">
            {suggestions.map((f) => (
              <button key={f.id} className="chip" onClick={() => choose(f)}>
                <FilePath path={f.path} />
              </button>
            ))}
          </div>
        </div>
      )}
      {error ? (
        <div className="notice">
          <p role="alert">{error}</p>
          <button className="button" onClick={() => reload((n) => n + 1)}>
            Retry
          </button>
        </div>
      ) : selected && !data ? (
        <div
          className="skeleton"
          role="status"
          aria-label="Loading dependency evidence"
        />
      ) : null}
      {selected && data && (
        <Traces
          watch={selected.id + direction + data.incoming.length}
          className={"dependency-columns show-" + direction}
        >
          {direction !== "outgoing" && column("incoming")}
          <div className="dependency-root" data-trace="root">
            <FileCode2 />
            <FilePath path={selected.path} />
            <small>
              {selected.language} · {selected.lines.toLocaleString("en")} lines
            </small>
            <button className="button compact" onClick={() => open(selected)}>
              Open file <ArrowUpRight />
            </button>
          </div>
          {direction !== "incoming" && column("outgoing")}
        </Traces>
      )}
      {data?.truncated && (
        <p role="status" className="card-body">
          Result limit reached. Open another file to inspect its direct
          relationships.
        </p>
      )}
    </section>
  );
}
