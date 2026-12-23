"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, type ReactNode } from "react";
import {
  Activity,
  Bell,
  BookOpen,
  Box,
  Check,
  ChevronsUpDown,
  ChevronRight,
  Command,
  FolderGit2,
  LayoutDashboard,
  Map,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  UserRound,
} from "lucide-react";
import { Brand } from "./Header";
import ThemeToggle from "./ThemeToggle";
import { Dialog } from "./Dialog";
import { useWorkspace } from "./WorkspaceData";
const places = [
  { name: "Overview", href: "/dashboard", Icon: LayoutDashboard },
  { name: "Repositories", href: "/dashboard/repositories", Icon: FolderGit2 },
  { name: "Runtime health", href: "/dashboard/health", Icon: Activity },
  { name: "Guide", href: "/guide", Icon: BookOpen },
  { name: "Roadmap", href: "/roadmap", Icon: Map },
];
const initials = (name: string) => {
  const words = name.split(/[\s_-]+/).filter(Boolean);
  return (words.length > 1 ? words.map((word) => word[0]).join("") : name)
    .slice(0, 2)
    .toUpperCase();
};
type Panel =
  | "Search workspace"
  | "Notifications"
  | "Local account"
  | "Select repository"
  | "Select workspace"
  | "Navigation"
  | null;
export default function WorkspaceShell({ children }: { children: ReactNode }) {
  const { items, locked, requestImport, unlock } = useWorkspace(),
    pathname = usePathname(),
    router = useRouter(),
    [panel, open] = useState<Panel>(null),
    [query, search] = useState(""),
    [compact, collapse] = useState(false),
    [lockError, setLockError] = useState("");
  const [unlockKey, setUnlockKey] = useState("");
  useEffect(() => {
    if (pathname !== "/dashboard") return;
    function redirectBookmark() {
      const hash = location.hash;
      if (hash === "#repositories" || hash === "#health") {
        router.replace("/dashboard/" + hash.slice(1) + location.search);
      }
    }
    redirectBookmark();
    window.addEventListener("hashchange", redirectBookmark);
    return () => window.removeEventListener("hashchange", redirectBookmark);
  }, [pathname, router]);
  const selected = items?.find((r) => pathname.endsWith("/" + r.id));
  const destination = places.find((place) => place.href === pathname)?.name;
  useEffect(() => {
    try {
      collapse(localStorage.getItem("devbrain-rail") === "compact");
    } catch {}
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search("");
        open((p) => (p === "Search workspace" ? null : "Search workspace"));
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  function go(href: string) {
    open(null);
    router.push(href);
  }
  const results = [
    ...places.map((p) => ({ label: p.name, href: p.href })),
    ...(items ?? []).map((r) => ({
      label: r.name,
      href: "/dashboard/repositories/" + r.id,
    })),
  ].filter((r) => r.label.toLowerCase().includes(query.toLowerCase()));
  const recent = [...(items ?? [])]
    .filter((r) => !r.archived || r.id === selected?.id)
    .sort((a, b) =>
      (b.last_scan_at || b.imported_at).localeCompare(
        a.last_scan_at || a.imported_at,
      ),
    )
    .slice(0, 6);
  const nav = (
    <>
      <div className="rail-brand">
        <Brand />
      </div>
      <button
        className="selector"
        title="Select workspace"
        aria-label="Select workspace"
        onClick={() => open("Select workspace")}
      >
        <Box />
        <span>Local workspace</span>
        <ChevronsUpDown />
      </button>
      <div className="rail-group">Workspace</div>
      {places.slice(0, 3).map(({ name, href, Icon }) => (
        <Link
          prefetch={false}
          key={href}
          href={href}
          className="rail-link"
          aria-label={name}
          title={name}
          aria-current={pathname === href ? "page" : undefined}
          onNavigate={() => open(null)}
        >
          <Icon />
          <span>{name}</span>
          {name === "Repositories" && !!items?.length && (
            <small aria-hidden="true">{items.length}</small>
          )}
        </Link>
      ))}
      <div className="rail-group">
        Repositories
        <button
          className="icon-button"
          disabled={!items}
          title={items ? "Select repository" : "Sign in to select a repository"}
          aria-label="Select repository"
          onClick={() => {
            search("");
            open("Select repository");
          }}
        >
          <ChevronsUpDown />
        </button>
      </div>
      {recent.map((r) => (
        <Link
          prefetch={false}
          key={r.id}
          href={"/dashboard/repositories/" + r.id}
          className="rail-link rail-repo"
          title={r.name}
          aria-current={r.id === selected?.id ? "page" : undefined}
          onNavigate={() => open(null)}
        >
          <i aria-hidden="true">{initials(r.name)}</i>
          <span>{r.name}</span>
          <b aria-hidden="true" className={"dot state-" + r.scan_state} />
        </Link>
      ))}
      {items && !items.length && (
        <p className="rail-note">Imported repositories appear here.</p>
      )}
      <div className="rail-group">Resources</div>
      {places.slice(3).map(({ href, name, Icon }) => (
        <Link
          prefetch={false}
          key={href}
          className="rail-link"
          href={href}
          title={name}
          aria-label={name}
          onNavigate={() => open(null)}
        >
          <Icon />
          <span>{name}</span>
        </Link>
      ))}
    </>
  );
  return (
    <div className={"app-shell" + (compact ? " compact-rail" : "")}>
      <aside className="rail" aria-label="Workspace sidebar">
        {nav}
        <button
          className="rail-link rail-bottom"
          aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
          title={compact ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => {
            collapse(!compact);
            try {
              localStorage.setItem("devbrain-rail", compact ? "" : "compact");
            } catch {}
          }}
        >
          {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
          <span>Collapse sidebar</span>
        </button>
      </aside>
      <div className="shell-main">
        <header className="command-bar">
          <button
            className="mobile-menu icon-button"
            title="Navigation"
            aria-label="Open navigation"
            onClick={() => open("Navigation")}
          >
            <Menu />
          </button>
          <nav aria-label="Breadcrumb" className="crumb">
            <Link prefetch={false} href="/dashboard">
              Workspace
            </Link>
            <ChevronRight />
            <strong>{selected?.name || destination || "Repository"}</strong>
          </nav>
          <div className="shell-tools">
            <button
              className="search-trigger"
              aria-label="Search workspace"
              title="Search workspace (Ctrl+K)"
              onClick={() => {
                search("");
                open("Search workspace");
              }}
            >
              <Search />
              <span>Search workspace</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="icon-button"
              aria-label="Notifications"
              disabled={!items}
              title="Notifications"
              onClick={() => open("Notifications")}
            >
              <Bell />
            </button>
            <ThemeToggle />
            <button
              className="icon-button"
              aria-label="Local account"
              title="Local account"
              onClick={() => {
                setLockError("");
                open("Local account");
              }}
            >
              <UserRound />
            </button>
          </div>
        </header>
        {children}
      </div>
      {panel && (
        <Dialog
          title={panel}
          drawer={panel === "Navigation" || panel === "Notifications"}
          onClose={() => {
            setUnlockKey("");
            open(null);
          }}
        >
          {panel === "Navigation" ? (
            <div className="mobile-links">{nav}</div>
          ) : panel === "Notifications" ? (
            <div className="dialog-body">
              {(items ?? []).length ? (
                (items ?? [])
                  .slice()
                  .sort((a, b) =>
                    (b.last_scan_at || b.imported_at).localeCompare(
                      a.last_scan_at || a.imported_at,
                    ),
                  )
                  .slice(0, 10)
                  .map((r) => (
                    <button
                      className="result"
                      key={r.id}
                      onClick={() => go("/dashboard/repositories/" + r.id)}
                    >
                      <Activity />
                      <span>
                        {r.name}
                        <small>
                          {r.scan_state} ·{" "}
                          {new Date(
                            r.last_scan_at || r.imported_at,
                          ).toLocaleString()}
                        </small>
                      </span>
                    </button>
                  ))
              ) : (
                <p>No scan activity available.</p>
              )}
            </div>
          ) : panel === "Local account" ? (
            <div className="dialog-body">
              <p>
                {locked
                  ? "This session is locked."
                  : "Local owner session · expires eight hours after sign-in"}
              </p>
              {locked && (
                <form
                  className="unlock-form"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    setLockError("");
                    try {
                      await unlock(unlockKey);
                      setUnlockKey("");
                      open(null);
                    } catch (error) {
                      setLockError((error as Error).message);
                    }
                  }}
                >
                  <label>
                    Workspace access key
                    <input
                      type="password"
                      value={unlockKey}
                      onChange={(event) => setUnlockKey(event.target.value)}
                      autoComplete="off"
                      required
                      data-dialog-initial-focus
                    />
                  </label>
                  <button className="button primary" disabled={!unlockKey}>
                    Unlock workspace
                  </button>
                </form>
              )}
              {!locked && items && (
                <button
                  className="button"
                  onClick={async () => {
                    try {
                      if (
                        !(await fetch("/api/session", { method: "DELETE" })).ok
                      )
                        throw Error();
                      location.assign("/dashboard");
                    } catch {
                      setLockError("Could not lock the session. Retry.");
                    }
                  }}
                >
                  Lock workspace
                </button>
              )}
              {lockError && <p role="alert">{lockError}</p>}
            </div>
          ) : panel === "Select workspace" ? (
            <div className="dialog-body">
              <button className="result" onClick={() => go("/dashboard")}>
                <Check /> Local workspace
              </button>
              <p>Catalog data is stored on this computer.</p>
            </div>
          ) : (
            <div className="dialog-body">
              <label
                className="search-box"
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" || e.key === "Enter") {
                    const first =
                      e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(
                        ".result",
                      );
                    if (first) {
                      e.preventDefault();
                      if (e.key === "Enter") first.click();
                      else first.focus();
                    }
                  }
                }}
              >
                <Search />
                <input
                  data-dialog-initial-focus
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  aria-label={
                    panel === "Select repository"
                      ? "Search registered repositories"
                      : "Search commands and repositories"
                  }
                  placeholder={
                    panel === "Select repository"
                      ? "Search by repository name"
                      : "Find a repository or destination"
                  }
                />
              </label>
              <div
                className="results"
                onKeyDown={(e) => {
                  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                  const options = Array.from(
                    e.currentTarget.querySelectorAll<HTMLButtonElement>(
                      "button",
                    ),
                  );
                  const index = options.indexOf(
                    document.activeElement as HTMLButtonElement,
                  );
                  if (options.length) {
                    e.preventDefault();
                    options[
                      (index +
                        (e.key === "ArrowDown" ? 1 : -1) +
                        options.length) %
                        options.length
                    ].focus();
                  }
                }}
              >
                {(panel === "Select repository"
                  ? results.filter((r) => r.href.includes("/repositories/"))
                  : results
                ).map((r) => (
                  <button
                    className="result"
                    key={r.href}
                    onClick={() => go(r.href)}
                  >
                    {r.href.includes("/repositories/") ? (
                      <FolderGit2 />
                    ) : (
                      <Command />
                    )}
                    {r.label}
                    <ChevronRight />
                  </button>
                ))}
                {!(panel === "Select repository"
                  ? results.some((r) => r.href.includes("/repositories/"))
                  : results.length) && (
                  <p>
                    {panel === "Select repository"
                      ? "No registered repositories match."
                      : "No matching destinations."}
                  </p>
                )}
              </div>
              {panel === "Select repository" && items && (
                <button
                  className="button"
                  onClick={() => {
                    const path = /^(?:[A-Z]:[\\\\/]|\/)/i.test(query.trim())
                      ? query.trim()
                      : "";
                    requestImport(path);
                    go("/dashboard/repositories");
                  }}
                >
                  Import local repository
                </button>
              )}
            </div>
          )}
        </Dialog>
      )}
    </div>
  );
}
