"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  FolderGit2,
  LockKeyhole,
  Plus,
} from "lucide-react";
import { api, type Repository } from "@/lib/catalog";
import { useWorkspace } from "./WorkspaceData";
import { Dialog } from "./Dialog";
import CatalogTable from "./CatalogTable";
export default function RepositoryLibrary() {
  const pathname = usePathname();
  const router = useRouter();
  const onRepositoryPage = pathname === "/dashboard/repositories";
  const { items, locked, error, unlock, refresh, importPath, requestImport } =
      useWorkspace(),
    [busy, wait] = useState(false),
    [problem, fail] = useState(""),
    [dirty, mark] = useState(false);
  const [showKey, reveal] = useState(false);
  function close() {
    if (
      !busy &&
      (!dirty || window.confirm("Discard this repository registration?"))
    ) {
      requestImport(null);
      mark(false);
      fail("");
    }
  }
  async function register(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    fail("");
    try {
      const r = await api<Repository>("", "POST", values);
      requestImport(null);
      mark(false);
      router.push("/dashboard/repositories/" + r.id);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section id="repositories" className="catalog card">
      <div className="card-head">
        <h2>
          <FolderGit2 /> {onRepositoryPage ? "Catalog" : "Repositories"}{" "}
          {items && <small>{items.length}</small>}
        </h2>
        {items && (
          <button
            className="button primary"
            onClick={() => {
              fail("");
              requestImport("");
              if (!onRepositoryPage) router.push("/dashboard/repositories");
            }}
          >
            <Plus />
            Import repository
          </button>
        )}
      </div>
      {error && (
        <div role="alert" className="notice">
          {error} <button onClick={refresh}>Retry</button>
        </div>
      )}
      {locked ? (
        <div className="unlock-layout">
          <div className="lock-symbol">
            <LockKeyhole />
          </div>
          <div className="unlock-copy">
            <h3>Unlock local workspace</h3>
            <p>
              Sign in through the Windows launcher to keep repository names and
              source private. Open the private link from the launcher if this
              browser session expired.
            </p>
            <form
              className="unlock-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const el = e.currentTarget;
                const key = String(new FormData(el).get("token"));
                el.reset();
                wait(true);
                try {
                  await unlock(key);
                  fail("");
                } catch (x) {
                  fail((x as Error).message);
                } finally {
                  wait(false);
                }
              }}
            >
              <label>
                Workspace access key
                <input
                  type={showKey ? "text" : "password"}
                  name="token"
                  autoComplete="off"
                  required
                />
              </label>
              <button
                type="button"
                className="icon-button"
                title={showKey ? "Hide workspace key" : "Show workspace key"}
                aria-label={
                  showKey ? "Hide workspace key" : "Show workspace key"
                }
                onClick={() => reveal((value) => !value)}
              >
                {showKey ? <EyeOff /> : <Eye />}
              </button>
              <button className="button primary" disabled={busy}>
                Unlock
              </button>
            </form>
            {problem && <p role="alert">{problem}</p>}
          </div>
        </div>
      ) : items ? (
        items.length ? (
          <CatalogTable items={items} />
        ) : (
          <div className="empty">
            <FolderGit2 />
            <h3>No repositories connected</h3>
            <p>Import a local Git directory to create its first index.</p>
            <Link className="text-link" href="/roadmap#milestone-2">
              See the import milestone <ArrowRight />
            </Link>
          </div>
        )
      ) : (
        !error && (
          <div
            className="skeleton"
            role="status"
            aria-label="Loading repositories"
          />
        )
      )}
      {onRepositoryPage && items && importPath !== null && (
        <Dialog title="Import repository" onClose={close}>
          <form
            className="import-form"
            onChange={() => mark(true)}
            onSubmit={register}
          >
            <p>Authorize one Git working tree for local, read-only indexing.</p>
            <label>
              Local Git directory
              <input
                data-dialog-initial-focus
                name="path"
                defaultValue={importPath}
                required
                maxLength={1000}
                placeholder="Absolute directory path"
              />
            </label>
            <label>
              Name <small>(optional)</small>
              <input name="name" maxLength={120} />
            </label>
            <label>
              Description <small>(optional)</small>
              <input name="description" maxLength={500} />
            </label>
            {problem && (
              <p className="notice" role="alert">
                {problem}
              </p>
            )}
            <footer>
              <button className="button" type="button" onClick={close}>
                Cancel
              </button>
              <button className="button primary" disabled={busy}>
                {busy ? "Registering…" : "Authorize and scan"}
              </button>
            </footer>
          </form>
        </Dialog>
      )}
    </section>
  );
}
