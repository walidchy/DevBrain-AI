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
  { name: "Repositories", href: "/dashboard#repositories", Icon: FolderGit2 },
  { name: "Runtime health", href: "/dashboard#health", Icon: Activity },
  { name: "Guide", href: "/guide", Icon: BookOpen },
  { name: "Roadmap", href: "/roadmap", Icon: Map },
];
type Panel =
  | "Search workspace"
  | "Notifications"
  | "Local account"
  | "Select repository"
  | "Select workspace"
  | "Navigation"
  | null;
export default function WorkspaceShell({ children }: { children: ReactNode }) {
  const { items, locked } = useWorkspace(),
    pathname = usePathname(),
    router = useRouter(),
    [panel, open] = useState<Panel>(null),
    [query, search] = useState(""),
    [compact, collapse] = useState(false),
    [section, setSection] = useState("");
  useEffect(() => {
    const update = () => setSection(location.hash);
    update();
    window.addEventListener("hashchange", update);
    window.addEventListener("popstate", update);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("popstate", update);
    };
  }, [pathname]);
  const selected = items?.find((r) => pathname.endsWith("/" + r.id));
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
          aria-current={
            pathname === "/dashboard" && href === "/dashboard" + section
              ? "page"
              : undefined
          }
          onClick={() => {
            setSection(href.includes("#") ? "#" + href.split("#")[1] : "");
            open(null);
          }}
        >
          <Icon />
          <span>{name}</span>
        </Link>
      ))}
      <button
        className="selector repo-selector"
        title="Select repository"
        aria-label="Select repository"
        onClick={() => {
          search("");
          open("Select repository");
        }}
      >
        <FolderGit2 />
        <span>{selected?.name || "Select repository"}</span>
        <ChevronsUpDown />
      </button>
      <div className="rail-group">Resources</div>
      {places.slice(3).map(({ href, name, Icon }) => (
        <Link
          prefetch={false}
          key={href}
          className="rail-link"
          href={href}
          title={name}
          aria-label={name}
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
            <strong>{selected?.name || "Overview"}</strong>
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
              onClick={() => open("Local account")}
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
          onClose={() => open(null)}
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
                  : "Local Windows workspace session"}
              </p>
              {!locked && items && (
                <button
                  className="button"
                  onClick={async () => {
                    await fetch("/api/session", { method: "DELETE" });
                    location.assign("/dashboard");
                  }}
                >
                  Lock workspace
                </button>
              )}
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
                  autoFocus
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  aria-label="Search commands and repositories"
                  placeholder="Find a repository or destination"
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
                  : results.length) && <p>No matching destinations.</p>}
              </div>
            </div>
          )}
        </Dialog>
      )}
    </div>
  );
}
