"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import SyntaxSummary from "./SyntaxSummary";
import type { SyntaxSummary as SyntaxData } from "@/lib/syntax";
import RepoOverview from "./RepoOverview";
import StatusPage from "./StatusPage";
import { Dialog } from "./Dialog";
import { ApiError } from "@/lib/catalog";
import {
  Archive,
  FolderTree,
  GitBranch,
  GitCommitHorizontal,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  active,
  api,
  date,
  type Detection,
  type Git,
  type Repository,
  type Scan,
  type SourceFile,
  type Stats,
} from "@/lib/catalog";
const Improvements = dynamic(() => import("./Improvements"));
const AssistantPanel = dynamic(() => import("./AssistantPanel"));
const DocumentationDraft = dynamic(() => import("./DocumentationDraft"));
const QualityPanel = dynamic(() => import("./QualityPanel"));
const CodeSearch = dynamic(() => import("./CodeSearch"));
const DependencyPanel = dynamic(() => import("./DependencyPanel"));
const SourceExplorer = dynamic(() => import("./SourceExplorer"), {
  loading: () => (
    <div className="skeleton" role="status" aria-label="Loading explorer" />
  ),
});

export default function RepositoryWorkbench({ id }: { id: string }) {
  const [repo, setRepo] = useState<Repository | null>(null),
    [scans, setScans] = useState<Scan[]>([]),
    [stats, setStats] = useState<Stats | null>(null),
    [files, setFiles] = useState<SourceFile[]>([]),
    [tech, setTech] = useState<Detection[]>([]),
    [git, setGit] = useState<Git | null>(null);
  const [syntax, setSyntax] = useState<SyntaxData | null>(null);
  const [tab, view] = useState("Overview"),
    [selected, select] = useState<SourceFile | null>(null),
    [citation, setCitation] = useState<{
      start_line: number;
      end_line: number;
      hash: string;
    } | null>(null),
    [sequence, reload] = useState(0),
    [error, fail] = useState(""),
    [errorCode, setErrorCode] = useState(0),
    [busy, wait] = useState(false),
    [remove, confirm] = useState(false);
  const [visitedSearch, markSearchVisited] = useState(false);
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
        const analysis = await api<SyntaxData>("/" + id + "/syntax");
        if (!current) return;
        setSyntax(analysis);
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
        if (current) {
          fail((e as Error).message);
          setErrorCode(e instanceof ApiError ? e.status : 503);
        }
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
  const running = active(scans[0]?.state);
  const open = (
    f: SourceFile,
    span?: { start_line: number; end_line: number },
  ) => {
    setCitation(span ? { ...span, hash: f.hash } : null);
    select(f);
    view("Explorer");
  };
  if (!repo && error)
    return (
      <StatusPage
        code={String(errorCode)}
        title={
          errorCode === 401
            ? "Workspace locked"
            : errorCode === 404
              ? "Repository unavailable"
              : errorCode === 403
                ? "Access denied"
                : "Repository service unavailable"
        }
        detail="Return to the workspace to check your session and runtime health."
        retry={() => {
          fail("");
          reload((n) => n + 1);
        }}
      />
    );
  return (
    <main className="wrap repo-workbench" id="main">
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
        <div
          className="skeleton"
          role="status"
          aria-label="Loading repository"
        />
      ) : (
        <>
          <div className="repo-heading">
            <div>
              <h1>{repo.name}</h1>
              {repo.description && <p>{repo.description}</p>}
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
          {running && syntax?.runs[0]?.state === "Scanning" && (
            <p role="status">
              Syntax analysis · {syntax.runs[0].processed} /{" "}
              {syntax.runs[0].supported} supported files checked
            </p>
          )}
          {scans[0]?.error && (
            <div role="alert" className="notice">
              {scans[0].error}
            </div>
          )}
          <nav className="repo-tabs" aria-label="Repository views">
            {[
              "Overview",
              "Explorer",
              "Dependencies",
              "Search",
              "Assistant",
              "Quality",
              "Documentation",
              "Improvements",
              "Scan history",
              "Settings",
            ].map((t) => (
              <button
                key={t}
                aria-current={t === tab ? "page" : undefined}
                onClick={() => {
                  if (t === "Search") markSearchVisited(true);
                  view(t);
                }}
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
              citation={citation}
              choose={(f) => {
                setCitation(null);
                select(f);
              }}
            />
          )}
          {visitedSearch && (
            <CodeSearch key={id} repo={id} files={files} open={open} visible={tab === "Search"} />
          )}
          {tab === "Assistant" && (
            <AssistantPanel repo={id} files={files} open={open} />
          )}
          {tab === "Documentation" &&
            (stats ? (
              <DocumentationDraft repo={repo} stats={stats} tech={tech} />
            ) : (
              <p>Complete a scan to generate a repository draft.</p>
            ))}
          {tab === "Improvements" && <Improvements repo={id} />}
          {tab === "Quality" && (
            <QualityPanel repo={id} files={files} open={open} />
          )}
          {tab === "Dependencies" && (
            <DependencyPanel repo={id} files={files} open={open} />
          )}
          {tab === "Overview" &&
            (!stats ? (
              <div className="empty">
                <FolderTree />
                <h3>Awaiting a completed index</h3>
                <p>Scan history records progress and any errors.</p>
              </div>
            ) : (
              <RepoOverview
                stats={stats}
                files={files}
                tech={tech}
                git={git}
                open={open}
              />
            ))}
          {tab === "Overview" && syntax && <SyntaxSummary data={syntax} />}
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
                <Dialog
                  title="Remove repository"
                  onClose={() => confirm(false)}
                >
                  <div className="dialog-body">
                    <p>
                      Remove {repo.name} and its scan history from this catalog?
                      Source files stay on disk.
                    </p>
                    <div className="hero-actions">
                      <button
                        className="button"
                        data-dialog-initial-focus
                        onClick={() => confirm(false)}
                      >
                        Keep repository
                      </button>
                      <button
                        className="button danger"
                        disabled={busy}
                        onClick={() => action("", "DELETE")}
                      >
                        Confirm removal
                      </button>
                    </div>
                  </div>
                </Dialog>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
