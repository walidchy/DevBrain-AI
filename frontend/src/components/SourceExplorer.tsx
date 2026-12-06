"use client";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronRight,
  Clipboard,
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
            <button aria-expanded={open} onClick={() => toggle(path)}>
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
            <FileCode2 size={14} />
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
    [opened, setOpened] = useState(new Set<string>()),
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
          <div className="eyebrow">FILES</div>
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
                <strong>{selected.path}</strong>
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
              {error ? (
                <div className="notice" role="alert">
                  {error}{" "}
                  <button onClick={() => refresh(retry + 1)}>
                    Retry preview
                  </button>
                </div>
              ) : content === null ? (
                <div className="skeleton" aria-label="Loading file" />
              ) : (
                <>
                  <div className="code-scroll">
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
