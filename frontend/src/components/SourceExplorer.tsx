"use client";
import { useEffect, useMemo, useState } from "react";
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
} from "lucide-react";
import { api, size, type SourceFile } from "@/lib/catalog";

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
function FileGlyph({ language }: { language: string }) {
  if (["JSON", "TypeScript", "JavaScript"].includes(language))
    return <Braces aria-hidden="true" />;
  if (["Markdown", "Text"].includes(language))
    return <FileText aria-hidden="true" />;
  if (language === "CSS") return <Hash aria-hidden="true" />;
  return <FileCode2 aria-hidden="true" />;
}
function Branch({
  node,
  prefix,
  opened,
  toggle,
  choose,
  selected,
  filter,
}: {
  node: Tree;
  prefix: string;
  opened: Set<string>;
  toggle: (p: string) => void;
  choose: (f: SourceFile) => void;
  selected?: string;
  filter: boolean;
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
            <FileGlyph language={f.language} />
            {f.path.split("/").at(-1)}
          </button>
        </li>
      ))}
    </ul>
  );
}
const tokens =
  /(\/\/.*$|^\s*#.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:async|await|class|const|def|export|from|function|if|import|interface|let|new|package|public|return|static|type|var|void|true|false|null|\d+)\b)/g;
function highlight(line: string) {
  return line.split(tokens).map((t, i) =>
    i % 2 ? (
      <span
        key={i}
        className={
          /^["']/.test(t)
            ? "syntax-string"
            : /^\s*(?:#|\/\/)/.test(t)
              ? "syntax-comment"
              : "syntax-key"
        }
      >
        {t}
      </span>
    ) : (
      t
    ),
  );
}
export default function SourceExplorer({
  repo,
  files,
  selected,
  choose,
}: {
  repo: string;
  files: SourceFile[];
  selected: SourceFile | null;
  choose: (f: SourceFile) => void;
}) {
  const [query, search] = useState(""),
    [lang, filter] = useState(""),
    [opened, setOpened] = useState(
      () =>
        new Set(
          selected?.path
            .split("/")
            .slice(0, -1)
            .map((_, i, a) => a.slice(0, i + 1).join("/")) ?? [],
        ),
    ),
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
  const [details, setDetails] = useState(false);
  const next = useMemo(() => nextLevel(tree, opened), [tree, opened]);
  useEffect(() => {
    let current = true;
    show(null);
    fail("");
    turn(0);
    copy("");
    if (selected)
      api<{ content: string }>(`/${repo}/files/${selected.id}/content`)
        .then((v) => {
          if (current) show(v.content);
        })
        .catch((e) => {
          if (current) fail(e.message);
        });
    return () => {
      current = false;
    };
  }, [repo, selected, retry]);
  const lines = useMemo(() => content?.split(/\r\n|\n|\r/) ?? [], [content]);
  const pages = Math.max(1, Math.ceil(lines.length / 100));
  return (
    <section className="explorer">
      <div className="explorer-tools">
        <label>
          <Search size={15} />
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
          <div className="tree-heading">
            <strong>Files</strong>
            {!query && !lang && next.length > 0 && (
              <button onClick={() => setOpened(new Set([...opened, ...next]))}>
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
              choose={choose}
              selected={selected?.id}
              filter={!!query || !!lang}
            />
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
                        {part} /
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
                {selected.language} · {size(selected.size)} · {selected.lines}{" "}
                lines · SHA-256 {selected.hash.slice(0, 12)}
              </div>
              {details && (
                <dl className="file-details">
                  <dt>SHA-256</dt>
                  <dd>{selected.hash}</dd>
                  <dt>Modified</dt>
                  <dd>{new Date(selected.modified_at).toLocaleString()}</dd>
                  <dt>Access</dt>
                  <dd>Read-only, hash-verified on preview</dd>
                </dl>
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
                          <div key={i}>
                            <span className="line-no">
                              {page * 100 + i + 1}
                            </span>
                            <code>{highlight(line)}</code>
                          </div>
                        ))}
                    </pre>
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
