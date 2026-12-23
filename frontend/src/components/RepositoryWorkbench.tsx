"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { SyntaxSummary as SyntaxData } from "@/lib/syntax";
import RepoOverview from "./RepoOverview";
import StatusPage from "./StatusPage";
import { Dialog } from "./Dialog";
import { ApiError } from "@/lib/catalog";
import {
  Archive,
  Bot,
  CircleGauge,
  FileText,
  FolderGit2,
  FolderTree,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  History,
  LayoutGrid,
  ListTodo,
  RefreshCw,
  Settings,
  TextSearch,
  Trash2,
} from "lucide-react";
import {
  active,
  ago,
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

const views = [
  { name: "Overview", Icon: LayoutGrid },
  { name: "Explorer", Icon: FolderTree },
  { name: "Dependencies", Icon: GitFork },
  { name: "Search", Icon: TextSearch },
  { name: "Assistant", Icon: Bot },
  { name: "Quality", Icon: CircleGauge },
  { name: "Documentation", Icon: FileText },
  { name: "Improvements", Icon: ListTodo },
  { name: "Scan history", Icon: History },
  { name: "Settings", Icon: Settings },
];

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
            <span className="repo-badge">
              <FolderGit2 />
            </span>
            <div>
              <h1>{repo.name}</h1>
              {repo.description && <p>{repo.description}</p>}
              <div className="repo-meta">
                <span className="chip">
                  <GitBranch /> {git?.branch || repo.branch || "Awaiting index"}
                </span>
                {git?.revision && (
                  <span className="chip" title={git.revision}>
                    <GitCommitHorizontal />
                    <code>{git.revision.slice(0, 10)}</code>
                  </span>
                )}
                <span className="chip">
                  <span className={"state state-" + scans[0]?.state}>
                    {repo.archived ? "Archived" : scans[0]?.state}
                  </span>
                </span>
                {repo.last_scan_at && (
                  <span className="chip" title={date(repo.last_scan_at)}>
                    Indexed {ago(repo.last_scan_at)}
                  </span>
                )}
                {git?.remote && <span className="chip">{git.remote}</span>}
              </div>
            </div>
            <button
              className="button primary"
              disabled={busy || running || repo.archived}
              onClick={() => action("/scans", "POST")}
            >
              <RefreshCw className={running ? "spin" : undefined} /> Refresh
              index
            </button>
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
            {views.map(({ name, Icon }) => (
              <button
                key={name}
                aria-current={name === tab ? "page" : undefined}
                onClick={(event) => {
                  if (name === "Search") markSearchVisited(true);
                  view(name);
                  event.currentTarget.scrollIntoView({
                    block: "nearest",
                    inline: "center",
                  });
                }}
              >
                <Icon aria-hidden="true" /> {name}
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
            <CodeSearch
              key={id}
              repo={id}
              files={files}
              open={open}
              visible={tab === "Search"}
            />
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
              <div className="empty card">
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
                syntax={syntax}
                open={open}
              />
            ))}
          {tab === "Scan history" && (
            <section className="card panel">
              <div className="card-head">
                <h2>
                  <History /> Indexing history <small>{scans.length}</small>
                </h2>
                <p>The last 30 scans of this repository</p>
              </div>
              <ol className="timeline scans card-body">
                {scans.map((s) => (
                  <li key={s.id} data-state={s.state}>
                    <div>
                      <strong className={"state state-" + s.state}>
                        {s.state}
                      </strong>
                      <small title={date(s.started_at)}>
                        {ago(s.started_at)} · {s.visited} visited · {s.indexed}{" "}
                        indexed
                      </small>
                    </div>
                    {s.error ? (
                      <p>{s.error}</p>
                    ) : (
                      <ul className="changes" aria-label="Changed files">
                        <li data-change={s.added > 0 ? "added" : undefined}>
                          {s.added} added
                        </li>
                        <li
                          data-change={s.modified > 0 ? "modified" : undefined}
                        >
                          {s.modified} modified
                        </li>
                        <li data-change={s.deleted > 0 ? "deleted" : undefined}>
                          {s.deleted} deleted
                        </li>
                        <li>{s.unchanged} unchanged</li>
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
              {!scans.length && (
                <p className="card-body">No scan has been recorded yet.</p>
              )}
            </section>
          )}
          {tab === "Settings" && (
            <section className="card panel">
              <div className="card-head">
                <h2>
                  <Settings /> Repository settings
                </h2>
              </div>
              <div className="card-body">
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
                <div className="setting-action">
                  <div>
                    <h3>{repo.archived ? "Restore" : "Archive"} this entry</h3>
                    <p>
                      An archived repository keeps its history. Source previews
                      and scans stay off until you restore it.
                    </p>
                  </div>
                  <button
                    className="button"
                    disabled={running || busy}
                    onClick={() =>
                      action("", "PATCH", { archived: !repo.archived })
                    }
                  >
                    <Archive />
                    {repo.archived ? "Restore" : "Archive"}
                  </button>
                </div>
                <div className="setting-action">
                  <div>
                    <h3>Forget this repository</h3>
                    <p>
                      Deletes its index, tasks and conversations from the
                      catalog. The files stay on disk.
                    </p>
                  </div>
                  <button
                    className="button danger"
                    disabled={running || busy}
                    onClick={() => confirm(true)}
                  >
                    <Trash2 />
                    Remove from catalog
                  </button>
                </div>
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
