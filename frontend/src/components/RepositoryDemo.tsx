"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  FileCode2,
  FolderGit2,
  GitBranch,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import CodeLine from "./CodeLine";
import FilePath from "./FilePath";
import Traces from "./Traces";
import demo from "@/lib/demo.json";
import type { Token } from "@/lib/highlight";

const starts = [
  "src/report.ts",
  "src/server/session.ts",
  "src/parser.ts",
  "package.json",
];
type Edge = (typeof demo.edges)[number];
type Reader = (path: string) => Token[][];

export default function RepositoryDemo({
  first,
}: {
  first: { path: string; lines: Token[][] };
}) {
  const [mode, select] = useState("Source"),
    [path, choose] = useState(first.path),
    [reader, setReader] = useState<{ read: Reader } | null>(null),
    [hovered, hover] = useState<Edge | null>(null);
  const source = useRef<HTMLDivElement>(null);
  const language =
    demo.files.find((file) => file.path === path)?.language ?? "Text";
  // The other files and the grammars arrive after the page is interactive.
  useEffect(() => {
    let current = true;
    void Promise.all([
      import("@/lib/highlight"),
      import("@/lib/demo-source.json"),
    ]).then(([{ highlightLines }, { default: files }]) => {
      if (current)
        setReader({
          read: (name) =>
            highlightLines(
              (files as Record<string, string>)[name].trimEnd(),
              demo.files.find((file) => file.path === name)!.language,
            ),
        });
    });
    return () => {
      current = false;
    };
  }, []);
  const lines = useMemo(
    () => (path === first.path ? first.lines : reader?.read(path)),
    [path, first, reader],
  );
  const incoming = useMemo(
    () => demo.edges.filter((edge) => edge.to === path),
    [path],
  );
  const outgoing = useMemo(
    () => demo.edges.filter((edge) => edge.from === path),
    [path],
  );
  const marked = new Set(outgoing.map((edge) => edge.line));
  function open(next: string) {
    hover(null);
    choose(next);
    select("Source");
    source.current?.scrollTo({ top: 0 });
  }
  const readable = (name: string | null) =>
    !!name && /^(src\/.*\.tsx?|package\.json)$/.test(name);
  const node = (edge: Edge, side: "in" | "out") => {
    const name = side === "in" ? edge.from : (edge.to ?? edge.module ?? "");
    const content = (
      <>
        {edge.to ? (
          <FileCode2 aria-hidden="true" />
        ) : (
          <Box aria-hidden="true" />
        )}
        <span>
          <FilePath path={name} />
          <small>{edge.names.join(", ")}</small>
        </span>
      </>
    );
    const events = {
      onPointerEnter: () => hover(edge),
      onPointerLeave: () => hover(null),
      onFocus: () => hover(edge),
      onBlur: () => hover(null),
      "data-trace": side,
      "data-lit": hovered === edge,
    };
    return (
      <li key={side + name + edge.line}>
        {readable(name) ? (
          <button className="demo-node" onClick={() => open(name)} {...events}>
            {content}
          </button>
        ) : (
          <span className="demo-node" {...events}>
            {content}
          </span>
        )}
      </li>
    );
  };
  return (
    <section className="demo" aria-label="Interactive example repository">
      <header>
        <span>
          <FolderGit2 /> {demo.name}
        </span>
        <span>
          <GitBranch /> {demo.branch}
        </span>
        <div className="demo-tabs">
          {["Source", "Evidence"].map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => select(m)}>
              {m === "Source" ? <FileCode2 /> : <ScanLine />}
              {m}
            </button>
          ))}
        </div>
      </header>
      <div className="demo-body">
        <div className="demo-map">
          <div className="demo-files">
            {starts.map((file) => (
              <button
                aria-pressed={path === file}
                key={file}
                onClick={() => open(file)}
              >
                {file.split("/").at(-1)}
              </button>
            ))}
          </div>
          <Traces watch={path}>
            <div>
              <small className="demo-side">Imported by</small>
              {incoming.length ? (
                <ul>{incoming.slice(0, 5).map((edge) => node(edge, "in"))}</ul>
              ) : (
                <p>No file imports it.</p>
              )}
            </div>
            <div className="demo-root" data-trace="root">
              <FileCode2 aria-hidden="true" />
              <strong>{path.split("/").at(-1)}</strong>
              <small>
                {demo.files.find((file) => file.path === path)?.lines} lines
              </small>
            </div>
            <div>
              <small className="demo-side">Imports</small>
              {outgoing.length ? (
                <ul>{outgoing.slice(0, 6).map((edge) => node(edge, "out"))}</ul>
              ) : (
                <p>It imports nothing.</p>
              )}
            </div>
          </Traces>
        </div>
        {mode === "Source" ? (
          <div className="demo-code">
            <div className="demo-crumb">
              <FilePath path={path} />
              <span>
                <ShieldCheck /> {language} · read-only
              </span>
            </div>
            <div
              ref={source}
              className="demo-source"
              role="region"
              aria-label="Sample source"
              tabIndex={0}
              aria-live="polite"
            >
              {lines ? (
                lines.map((tokens, i) => (
                  <div
                    key={path + i}
                    data-marked={marked.has(i + 1) || undefined}
                    data-lit={
                      (hovered?.from === path && hovered.line === i + 1) ||
                      undefined
                    }
                  >
                    <i>{i + 1}</i>
                    <code>
                      <CodeLine tokens={tokens} />
                    </code>
                  </div>
                ))
              ) : (
                <p>Opening {path}…</p>
              )}
            </div>
          </div>
        ) : (
          <div
            className="demo-evidence"
            role="region"
            aria-label="Sample technology evidence"
            tabIndex={0}
          >
            {Array.from(
              new Set(demo.stack.map((fact) => fact.name)),
              (name) => (
                <div key={name}>
                  <strong>{name}</strong>
                  <ul>
                    {demo.stack
                      .filter((fact) => fact.name === name)
                      .map((fact) => (
                        <li key={fact.evidence}>
                          <code>{fact.evidence}</code>
                          <small data-confidence={fact.confidence}>
                            {fact.confidence}
                          </small>
                        </li>
                      ))}
                  </ul>
                </div>
              ),
            )}
          </div>
        )}
      </div>
      <footer>
        <span className="live-dot" /> Recorded scan of the sample repository
        <span>
          {demo.stats.files} files ·{" "}
          {demo.stats.source_lines.toLocaleString("en")} source lines ·{" "}
          {demo.syntax.symbols} symbols · {demo.syntax.imports} imports
        </span>
      </footer>
    </section>
  );
}
