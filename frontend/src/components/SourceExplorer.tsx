"use client";
import { useEffect, useMemo, useState, useRef } from "react";
import {
  ChevronRight,
  Clipboard,
  Braces,
  FileText,
  Hash,
  Info,
  FileCode2,
  Folder,
  FolderOpen,
  Search,
  ShieldCheck,
} from "lucide-react";
import { api, size, type SourceFile } from "@/lib/catalog";

import { highlightLines } from "@/lib/highlight";
import { colorOf, families, isSource, type Family } from "@/lib/languages";
import CodeLine from "./CodeLine";
import Minimap from "./Minimap";
import SymbolPanel from "./SymbolPanel";
import type { FileSyntax, Hit } from "@/lib/syntax";

type Tree = { dirs: Map<string, Tree>; files: SourceFile[] };
function build(files: SourceFile[]) {
  const root: Tree = { dirs: new Map(), files: [] };
  for (const f of files) {
    const parts = f.path.split("/");
    let node = root;
    for (const part of parts.slice(0, -1)) {
      if (!node.dirs.has(part))
        node.dirs.set(part, { dirs: new Map(), files: [] });
      node = node.dirs.get(part)!;
    }
    node.files.push(f);
  }
  return root;
}
// Breadth-first expansion exposes one directory level per action.
function nextLevel(tree: Tree, opened: Set<string>) {
  let frontier = Array.from(tree.dirs, ([path, node]) => ({ path, node }));
  while (frontier.length) {
    const closed = frontier.filter((x) => !opened.has(x.path));
    if (closed.length) return closed.map((x) => x.path);
    frontier = frontier.flatMap((x) =>
      Array.from(x.node.dirs, ([n, node]) => ({
        path: x.path + "/" + n,
        node,
      })),
    );
  }
  return [];
}
function FileGlyph({ language, list }: { language: string; list: Family[] }) {
  const Icon = ["JSON", "TypeScript", "JavaScript"].includes(language)
    ? Braces
    : ["Markdown", "Text"].includes(language)
      ? FileText
      : language === "CSS"
        ? Hash
        : FileCode2;
  return (
    <Icon
      aria-hidden="true"
      style={{
        color: isSource(language) ? colorOf(language, list) : "var(--quiet)",
      }}
    />
  );
}
function Branch({
  node,
  prefix,
  opened,
  toggle,
  choose,
  selected,
  filter,
  list,
}: {
  node: Tree;
  prefix: string;
  opened: Set<string>;
  toggle: (p: string) => void;
  choose: (f: SourceFile) => void;
  selected?: string;
  filter: boolean;
  list: Family[];
}) {
  return (
    <ul>
      {Array.from(node.dirs, ([name, child]) => {
        const path = prefix + name,
          open = filter || opened.has(path);
        return (
          <li key={path}>
            <button
              disabled={filter}
              aria-expanded={open}
              onClick={() => toggle(path)}
            >
              <ChevronRight
                size={12}
                style={{ transform: open ? "rotate(90deg)" : undefined }}
              />
              {open ? <FolderOpen size={15} /> : <Folder size={15} />} {name}
            </button>
            {open && (
              <Branch
                node={child}
                prefix={path + "/"}
                opened={opened}
                toggle={toggle}
                choose={choose}
                selected={selected}
                filter={filter}
                list={list}
              />
            )}
          </li>
        );
      })}
      {node.files.map((f) => (
        <li key={f.id}>
          <button
            className={f.id === selected ? "selected" : ""}
            title={f.path}
            onClick={() => choose(f)}
          >
            <FileGlyph language={f.language} list={list} />
            {f.path.split("/").at(-1)}
          </button>
        </li>
      ))}
    </ul>
  );
}
export default function SourceExplorer({
  repo,
  files,
  selected,
  choose,
  citation,
}: {
  repo: string;
  files: SourceFile[];
  citation?: { start_line: number; end_line: number; hash: string } | null;
  selected: SourceFile | null;
  choose: (f: SourceFile) => void;
}) {
  const [query, search] = useState(""),
    [lang, filter] = useState(""),
    [opened, setOpened] = useState(() => new Set<string>()),
    [width, resize] = useState(32);
  const [content, show] = useState<string | null>(null),
    [error, fail] = useState(""),
    [retry, refresh] = useState(0),
    [page, turn] = useState(0),
    [copied, copy] = useState("");
  const tree = useMemo(
    () =>
      build(
        files.filter(
          (f) =>
            (!lang || f.language === lang) &&
            f.path.toLowerCase().includes(query.toLowerCase()),
        ),
      ),
    [files, query, lang],
  );
  // The tree follows the open file, whichever view it was opened from.
  useEffect(() => {
    if (!selected) return;
    const folders = selected.path.split("/").slice(0, -1);
    setOpened(
      (old) =>
        new Set([
          ...old,
          ...folders.map((_, i) => folders.slice(0, i + 1).join("/")),
        ]),
    );
  }, [selected]);
  const list = useMemo(() => families(files), [files]);
  const [mode, setMode] = useState<"Files" | "Symbols">("Files");
  const [hit, setHit] = useState<Hit | null>(null);
  const [syntax, setSyntax] = useState<FileSyntax | null>(null),
    [syntaxError, setSyntaxError] = useState("");
  const startLine = useRef<HTMLDivElement>(null);
  const [manualLine, setManualLine] = useState(0);
  const [toolFeedback, setToolFeedback] = useState("");
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        setMode("Symbols");
        document
          .querySelector<HTMLInputElement>(
            '[aria-label="Search repository symbols"]',
          )
          ?.focus();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    let current = true;
    setSyntax(null);
    setSyntaxError("");
    if (selected)
      api<FileSyntax>("/" + repo + "/files/" + selected.id + "/syntax")
        .then((v) => {
          if (current && v.hash === selected.hash) setSyntax(v);
          else if (current)
            setSyntaxError("The file outline changed. Refresh the index.");
        })
        .catch(() => {
          if (current) setSyntaxError("File outline unavailable.");
        });
    return () => {
      current = false;
    };
  }, [repo, selected, retry]);
  function pickSymbol(value: Hit) {
    const file = files.find((f) => f.id === value.file_id);
    if (!file || file.hash !== value.hash) {
      fail("Source version changed. Refresh the index.");
      return;
    }
    show(null);
    setHit(value);
    choose(file);
    refresh((n) => n + 1);
  }
  const range = hit ?? citation;
  const definition =
    hit && syntax?.hash === hit.hash
      ? syntax.facts?.definitions[hit.symbol_id]
      : null;
  const [details, setDetails] = useState(false);
  const next = useMemo(() => nextLevel(tree, opened), [tree, opened]);
  useEffect(() => {
    let current = true;
    show(null);
    fail("");
    setManualLine(0);
    setToolFeedback("");
    turn(0);
    copy("");
    if (selected)
      api<{ content: string; hash: string }>(
        `/${repo}/files/${selected.id}/content`,
      )
        .then((v) => {
          if (!current) return;
          if (
            v.hash !== selected.hash ||
            (range && range.hash !== v.hash) ||
            (hit && (v.hash !== hit.hash || hit.file_id !== selected.id))
          ) {
            fail("Source version changed. Refresh the index.");
            return;
          }
          turn(range ? Math.floor((range.start_line - 1) / 100) : 0);
          show(v.content);
        })
        .catch((e) => {
          if (current) fail(e.message);
        });
    return () => {
      current = false;
    };
  }, [repo, selected, retry, hit, range]);
  useEffect(() => {
    if ((range || manualLine) && content !== null) startLine.current?.focus();
  }, [range, content, manualLine, page]);
  const lines = useMemo(
    () =>
      content === null ? [] : highlightLines(content, selected?.language ?? ""),
    [content, selected?.language],
  );
  const jump = (line: number) => {
    setManualLine(line);
    turn(Math.floor((line - 1) / 100));
    setToolFeedback("At line " + line + ".");
    if (line === manualLine) startLine.current?.focus();
  };
  const pages = Math.max(1, Math.ceil(lines.length / 100));
  return (
    <section className="explorer card">
      <div className="explorer-tools">
        <label className="search-box">
          <Search />
          <input
            aria-label="Search filenames"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Search filenames"
          />
        </label>
        <select
          aria-label="Filter by language"
          value={lang}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All languages</option>
          {Array.from(new Set(files.map((f) => f.language)))
            .sort()
            .map((l) => (
              <option key={l}>{l}</option>
            ))}
        </select>
        <label className="resize">
          Tree width
          <input
            type="range"
            min="22"
            max="52"
            value={width}
            onChange={(e) => resize(+e.target.value)}
          />
        </label>
      </div>
      <div
        className="explorer-split"
        style={{ gridTemplateColumns: width + "% minmax(0,1fr)" }}
      >
        <div className="tree">
          <div className="outline-switch" aria-label="Explorer navigation">
            {(["Files", "Symbols"] as const).map((v) => (
              <button
                key={v}
                aria-pressed={mode === v}
                title={v === "Symbols" ? "Symbols (Alt+S)" : v}
                onClick={() => setMode(v)}
              >
                {v}
              </button>
            ))}
          </div>
          {mode === "Symbols" ? (
            <SymbolPanel
              repo={repo}
              file={selected}
              syntax={syntax}
              problem={syntaxError}
              pick={pickSymbol}
            />
          ) : (
            <>
              <div className="tree-heading">
                <strong>Files</strong>
                {!query && !lang && next.length > 0 && (
                  <button
                    onClick={() => setOpened(new Set([...opened, ...next]))}
                  >
                    Expand level
                  </button>
                )}
              </div>
              {!tree.dirs.size && !tree.files.length ? (
                <p>No matching files.</p>
              ) : (
                <Branch
                  node={tree}
                  prefix=""
                  opened={opened}
                  toggle={(p) =>
                    setOpened((old) => {
                      const next = new Set(old);
                      if (!next.delete(p)) next.add(p);
                      return next;
                    })
                  }
                  choose={(f) => {
                    setHit(null);
                    choose(f);
                  }}
                  selected={selected?.id}
                  filter={!!query || !!lang}
                  list={list}
                />
              )}
            </>
          )}
        </div>
        <div className="viewer">
          {!selected ? (
            <div className="empty">
              <FileCode2 />
              <h3>Select a source file</h3>
              <p>
                Choose an indexed file to inspect its current verified contents.
              </p>
            </div>
          ) : (
            <>
              <header>
                <nav aria-label="File breadcrumb" className="file-breadcrumb">
                  {selected.path.split("/").map((part, i, parts) =>
                    i === parts.length - 1 ? (
                      <strong key={i}>{part}</strong>
                    ) : (
                      <button
                        key={i}
                        onClick={() => {
                          filter("");
                          search(parts.slice(0, i + 1).join("/") + "/");
                        }}
                      >
                        {part}/
                      </button>
                    ),
                  )}
                </nav>
                <button
                  className="icon-button"
                  title="File information"
                  aria-label="File information"
                  aria-expanded={details}
                  onClick={() => setDetails(!details)}
                >
                  <Info />
                </button>
                <button
                  className="button compact"
                  disabled={content === null}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(content!);
                      copy("Copied");
                    } catch {
                      copy("Copy unavailable");
                    }
                  }}
                >
                  <Clipboard size={14} />
                  {copied || "Copy code"}
                </button>
              </header>
              <div className="code-meta">
                <span className="verified">
                  <ShieldCheck /> Read-only
                </span>
                {selected.language} · {size(selected.size)} · {selected.lines}{" "}
                lines · SHA-256 {selected.hash.slice(0, 12)}
              </div>
              {definition && content !== null && (
                <div className="symbol-metadata">
                  <strong>{definition.name}</strong>
                  <span>
                    {definition.method ? "method" : definition.kind} · lines{" "}
                    {definition.start_line}–{definition.end_line}
                  </span>
                  {definition.decorators.map((d, i) => (
                    <code key={i}>@{d}</code>
                  ))}
                  {!!definition.parameters.length && (
                    <span>
                      Parameters ·{" "}
                      {definition.parameters
                        .map(
                          (p) =>
                            p.name + (p.annotation ? ": " + p.annotation : ""),
                        )
                        .join(", ")}
                    </span>
                  )}
                  {definition.returns && (
                    <span>Returns · {definition.returns}</span>
                  )}
                </div>
              )}
              {content !== null && syntax?.facts && (
                <details className="file-bindings">
                  <summary>
                    Imports ({syntax.facts.imports.length}) and exports (
                    {syntax.facts.exports.length})
                  </summary>
                  {(["imports", "exports"] as const).map((k) => (
                    <div key={k}>
                      <strong>{k}</strong>
                      {syntax.facts![k].length ? (
                        <ul>
                          {syntax.facts![k].map((b, i) => (
                            <li key={i}>
                              {b.name}
                              {b.alias ? " as " + b.alias : ""}{" "}
                              {b.module && " · " + b.module} · L{b.start_line}–
                              {b.end_line}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>None recorded.</p>
                      )}
                    </div>
                  ))}
                </details>
              )}
              {details && (
                <>
                  <dl className="file-details">
                    <dt>SHA-256</dt>
                    <dd>{selected.hash}</dd>
                    <dt>Modified</dt>
                    <dd>{new Date(selected.modified_at).toLocaleString()}</dd>
                    <dt>Access</dt>
                    <dd>Read-only, hash-verified on preview</dd>
                  </dl>
                  {content !== null && (
                    <div className="file-tools">
                      <button
                        className="button compact"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(selected.path);
                            setToolFeedback("Path copied.");
                          } catch {
                            setToolFeedback("Clipboard unavailable.");
                          }
                        }}
                      >
                        Copy path
                      </button>
                      <button
                        className="button compact"
                        onClick={async () => {
                          const first =
                            manualLine || range?.start_line || page * 100 + 1;
                          const last = manualLine || range?.end_line || first;
                          try {
                            await navigator.clipboard.writeText(
                              selected.path +
                                "#L" +
                                first +
                                (last === first ? "" : "–L" + last) +
                                " · SHA-256 " +
                                selected.hash,
                            );
                            setToolFeedback("Citation copied.");
                          } catch {
                            setToolFeedback("Clipboard unavailable.");
                          }
                        }}
                      >
                        Copy citation
                      </button>
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          const target = Number(
                            new FormData(event.currentTarget).get("line"),
                          );
                          if (
                            target < 1 ||
                            target > selected.lines ||
                            !Number.isInteger(target)
                          )
                            return;
                          jump(target);
                        }}
                      >
                        <label>
                          Line{" "}
                          <input
                            name="line"
                            type="number"
                            min={1}
                            max={Math.max(1, selected.lines)}
                            required
                          />
                        </label>
                        <button
                          className="button compact"
                          disabled={!selected.lines}
                        >
                          Go to line
                        </button>
                      </form>
                      <span role="status">{toolFeedback}</span>
                    </div>
                  )}
                </>
              )}
              {error ? (
                <div className="notice" role="alert">
                  {error}{" "}
                  <button onClick={() => refresh(retry + 1)}>
                    Retry preview
                  </button>
                </div>
              ) : content === null ? (
                <div
                  className="skeleton"
                  role="status"
                  aria-label="Loading file"
                />
              ) : (
                <>
                  <div className="code-frame">
                    <div
                      className="code-scroll"
                      role="region"
                      aria-label="Read-only file contents"
                      tabIndex={0}
                    >
                      <pre>
                        {lines
                          .slice(page * 100, page * 100 + 100)
                          .map((line, i) => (
                            <div
                              key={i}
                              data-line={page * 100 + i + 1}
                              tabIndex={-1}
                              ref={
                                (manualLine || range?.start_line) ===
                                page * 100 + i + 1
                                  ? startLine
                                  : undefined
                              }
                              className={
                                (
                                  manualLine
                                    ? page * 100 + i + 1 === manualLine
                                    : range &&
                                      page * 100 + i + 1 >= range.start_line &&
                                      page * 100 + i + 1 <= range.end_line
                                )
                                  ? "selected-line"
                                  : undefined
                              }
                            >
                              <span className="line-no">
                                {page * 100 + i + 1}
                              </span>
                              <code>
                                <CodeLine tokens={line} />
                              </code>
                            </div>
                          ))}
                      </pre>
                    </div>
                    <Minimap
                      lines={lines}
                      range={
                        manualLine
                          ? { start_line: manualLine, end_line: manualLine }
                          : range
                      }
                      go={jump}
                    />
                  </div>
                  {pages > 1 && (
                    <div className="pager">
                      <button disabled={!page} onClick={() => turn(page - 1)}>
                        Previous
                      </button>{" "}
                      {page + 1} / {pages}{" "}
                      <button
                        disabled={page + 1 >= pages}
                        onClick={() => turn(page + 1)}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
