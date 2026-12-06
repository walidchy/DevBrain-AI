"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Archive,
  ChevronRight,
  FileCode2,
  FolderTree,
  GitBranch,
  GitCommitHorizontal,
  Layers3,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  active,
  api,
  date,
  size,
  type Detection,
  type Git,
  type Repository,
  type Scan,
  type SourceFile,
  type Stats,
} from "@/lib/catalog";
import SourceExplorer from "./SourceExplorer";

const source = (f: SourceFile) =>
  !["JSON", "XML", "YAML", "TOML", "Markdown", "Text", "Properties"].includes(
    f.language,
  );
const palettes = [
  "#e98d69",
  "#6eb6af",
  "#c7a45e",
  "#86a3cf",
  "#b092ba",
  "#8fad74",
];
export default function RepositoryWorkbench({ id }: { id: string }) {
  const [repo, setRepo] = useState<Repository | null>(null),
    [scans, setScans] = useState<Scan[]>([]),
    [stats, setStats] = useState<Stats | null>(null),
    [files, setFiles] = useState<SourceFile[]>([]),
    [tech, setTech] = useState<Detection[]>([]),
    [git, setGit] = useState<Git | null>(null);
  const [tab, view] = useState("Overview"),
    [selected, select] = useState<SourceFile | null>(null),
    [sequence, reload] = useState(0),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [remove, confirm] = useState(false);
  useEffect(() => {
    let current = true;
    let timer: ReturnType<typeof setTimeout>;
    let stamp = "";
    async function load() {
      try {
        const [r, s] = await Promise.all([
          api<Repository>("/" + id),
          api<Scan[]>("/" + id + "/scans"),
        ]);
        if (!current) return;
        setRepo(r);
        setScans(s);
        if (r.last_scan_at && stamp !== r.last_scan_at) {
          const [metrics, tree, stack, history] = await Promise.all([
            api<Stats>("/" + id + "/statistics"),
            api<SourceFile[]>("/" + id + "/tree"),
            api<Detection[]>("/" + id + "/technologies"),
            api<Git>("/" + id + "/git"),
          ]);
          if (!current) return;
          stamp = r.last_scan_at;
          setStats(metrics);
          setFiles(tree);
          setTech(stack);
          setGit(history);
          select((old) => tree.find((f) => f.id === old?.id) || null);
        }
        if (s[0] && active(s[0].state)) timer = setTimeout(load, 800);
      } catch (e) {
        if (current) fail((e as Error).message);
      }
    }
    void load();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [id, sequence]);
  async function action(path: string, method: string, data?: unknown) {
    wait(true);
    fail("");
    try {
      await api("/" + id + path, method, data);
      if (method === "DELETE" && !path) location.assign("/dashboard");
      else reload((n) => n + 1);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
      confirm(false);
    }
  }
  const running = active(scans[0]?.state),
    langs = Object.entries(stats?.languages ?? {}).sort((a, b) => b[1] - a[1]);
  const manifests = files.filter((f) =>
    /(^|\/)(package\.json|pom\.xml|composer\.json|pyproject\.toml|requirements[^/]*\.txt|build\.gradle)$/.test(
      f.path,
    ),
  );
  const signals = [
    ["README", "readme"],
    ["Tests", "tests"],
    ["CI/CD", "ci"],
    ["Configuration", "configuration"],
  ].map(([label, key]) => [label, stats?.structure[key] ?? false] as const);
  const open = (f: SourceFile) => {
    select(f);
    view("Explorer");
  };
  return (
    <main className="wrap repo-workbench" id="main">
      <Link className="text-link" href="/dashboard">
        <ArrowLeft size={14} /> Workspace
      </Link>
      {error && (
        <div role="alert" className="notice">
          {error}{" "}
          <button
            onClick={() => {
              fail("");
              reload((n) => n + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}
      {!repo ? (
        <div className="skeleton" aria-label="Loading repository" />
      ) : (
        <>
          <div className="repo-heading">
            <div>
              <div className="eyebrow">
                <span className="rule" /> REPOSITORY INTELLIGENCE
              </div>
              <h1>{repo.name}</h1>
              <p>{repo.description || repo.root}</p>
            </div>
            <button
              className="button primary"
              disabled={busy || running || repo.archived}
              onClick={() => action("/scans", "POST")}
            >
              <RefreshCw size={15} /> Refresh index
            </button>
          </div>
          <div className="repo-meta">
            <span>
              <GitBranch size={14} />{" "}
              {git?.branch || repo.branch || "Awaiting index"}
            </span>
            {git?.revision && (
              <span title={git.revision}>
                <GitCommitHorizontal size={15} />
                {git.revision.slice(0, 10)}
              </span>
            )}
            <span>{repo.archived ? "Archived" : scans[0]?.state}</span>
            {git?.remote && <span>{git.remote}</span>}
          </div>
          {running && (
            <div role="status" className="notice">
              {scans[0].state} · {scans[0].visited} entries visited ·{" "}
              {scans[0].indexed} eligible files{" "}
              <button onClick={() => action("/scans/" + scans[0].id, "DELETE")}>
                Cancel scan
              </button>
            </div>
          )}
          {scans[0]?.error && (
            <div role="alert" className="notice">
              {scans[0].error}
            </div>
          )}
          <nav className="repo-tabs" aria-label="Repository views">
            {["Overview", "Explorer", "Scan history", "Settings"].map((t) => (
              <button
                key={t}
                aria-current={t === tab ? "page" : undefined}
                onClick={() => view(t)}
              >
                {t}
              </button>
            ))}
          </nav>
          {tab === "Explorer" && (
            <SourceExplorer
              repo={id}
              files={files}
              selected={selected}
              choose={select}
            />
          )}
          {tab === "Overview" &&
            (!stats ? (
              <div className="empty">
                <FolderTree />
                <h3>Awaiting a completed index</h3>
                <p>Scan history records progress and any errors.</p>
              </div>
            ) : (
              <>
                <div className="metrics">
                  {[
                    [stats.files, "Indexed files"],
                    [stats.source_lines, "Source lines"],
                    [size(stats.bytes), "Indexed size"],
                    [langs.length, "File languages"],
                  ].map(([n, l]) => (
                    <div key={l}>
                      <small>{l}</small>
                      <strong>
                        {typeof n === "number" ? n.toLocaleString() : n}
                      </strong>
                    </div>
                  ))}
                </div>
                <div className="repo-columns">
                  <section>
                    <h2>
                      <Layers3 /> Language distribution
                    </h2>
                    <div
                      className="lang-bar"
                      aria-label="Share of indexed files"
                    >
                      {langs.map(([l, n], i) => (
                        <span
                          key={l}
                          style={{
                            width: (100 * n) / stats.files + "%",
                            background: palettes[i % 6],
                          }}
                        />
                      ))}
                    </div>
                    <div className="lang-legend">
                      {langs.map(([l, n], i) => (
                        <span key={l}>
                          <i style={{ background: palettes[i % 6] }} />
                          {l} <b>{n}</b>
                        </span>
                      ))}
                    </div>
                    <h2>Technology evidence</h2>
                    {tech.length ? (
                      <dl className="detections">
                        {Array.from(new Set(tech.map((t) => t.name))).map(
                          (name) => (
                            <div key={name}>
                              <dt>{name}</dt>
                              <dd>
                                {tech
                                  .filter((t) => t.name === name)
                                  .map((t) => (
                                    <div key={t.evidence}>
                                      <small>{t.confidence}</small> {t.evidence}
                                    </div>
                                  ))}
                              </dd>
                            </div>
                          ),
                        )}
                      </dl>
                    ) : (
                      <p>No supported technology signatures found.</p>
                    )}
                  </section>
                  <section>
                    <h2>
                      <FolderTree /> Structure
                    </h2>
                    <div className="signals">
                      {signals.map(([s, p]) => (
                        <span key={s}>
                          {s} <b>{p ? "Present" : "Unseen"}</b>
                        </span>
                      ))}
                    </div>
                    <h3>Dependency manifests</h3>
                    {manifests.length ? (
                      manifests.map((f) => (
                        <button
                          className="file-link"
                          key={f.id}
                          onClick={() => open(f)}
                        >
                          <FileCode2 size={14} />
                          {f.path}
                          <ChevronRight size={13} />
                        </button>
                      ))
                    ) : (
                      <p>No indexed manifests.</p>
                    )}
                    <h3>Largest source files</h3>
                    {[...files]
                      .filter(source)
                      .sort((a, b) => b.size - a.size)
                      .slice(0, 5)
                      .map((f) => (
                        <button
                          className="file-link"
                          key={f.id}
                          onClick={() => open(f)}
                        >
                          {f.path}
                          <small>{size(f.size)}</small>
                        </button>
                      ))}
                  </section>
                </div>
                <section className="repo-section">
                  <h2>
                    <GitCommitHorizontal /> Recent first-parent commits
                  </h2>
                  {git?.history.length ? (
                    git.history.map((c) => (
                      <div className="commit-row" key={c.hash}>
                        <code>{c.hash.slice(0, 9)}</code>
                        <span>{c.subject}</span>
                        <small>{date(c.date)}</small>
                      </div>
                    ))
                  ) : (
                    <p>Commit details unavailable for this revision.</p>
                  )}
                </section>
              </>
            ))}
          {tab === "Scan history" && (
            <section className="repo-section">
              <h2>Indexing history</h2>
              {scans.map((s) => (
                <article className="scan-row" key={s.id}>
                  <strong>{s.state}</strong>
                  <span>{date(s.started_at)}</span>
                  <small>
                    {s.visited} visited · {s.indexed} indexed
                  </small>
                  <p>
                    {s.error ||
                      `${s.added} added · ${s.modified} modified · ${s.deleted} deleted · ${s.unchanged} unchanged`}
                  </p>
                </article>
              ))}
            </section>
          )}
          {tab === "Settings" && (
            <section className="repo-section">
              <h2>Repository settings</h2>
              <dl className="settings">
                {Object.entries({
                  Location: repo.root,
                  Imported: date(repo.imported_at),
                  "Last successful scan": date(repo.last_scan_at),
                  "Latest commit": git?.revision || "Unborn or unavailable",
                }).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="hero-actions">
                <button
                  className="button"
                  disabled={running || busy}
                  onClick={() =>
                    action("", "PATCH", { archived: !repo.archived })
                  }
                >
                  <Archive size={15} />
                  {repo.archived ? "Restore" : "Archive"}
                </button>
                <button
                  className="button"
                  disabled={running || busy}
                  onClick={() => confirm(true)}
                >
                  <Trash2 size={15} />
                  Remove from catalog
                </button>
              </div>
              {remove && (
                <div className="notice">
                  Remove this index and its scan history? Source files stay on
                  disk.{" "}
                  <button onClick={() => action("", "DELETE")}>
                    Confirm removal
                  </button>{" "}
                  <button onClick={() => confirm(false)}>
                    Keep repository
                  </button>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
