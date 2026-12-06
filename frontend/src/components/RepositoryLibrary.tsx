"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  FolderGit2,
  GitBranch,
  LockKeyhole,
  Plus,
} from "lucide-react";
import { ApiError, api, type Repository } from "@/lib/catalog";

export default function RepositoryLibrary() {
  const [items, setItems] = useState<Repository[] | null>(null),
    [locked, setLocked] = useState(false),
    [error, setError] = useState("");
  const [form, setForm] = useState(false),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError("");
    try {
      setItems(await api<Repository[]>());
      setLocked(false);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setLocked(true);
        setItems(null);
      } else setError((e as Error).message);
    }
  }, []);
  const unlock = useCallback(
    async (token: string) => {
      setBusy(true);
      try {
        const response = await fetch("/api/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        if (!response.ok) throw Error((await response.json()).error);
        await load();
      } catch (e) {
        setLocked(true);
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [load],
  );
  useEffect(() => {
    const token = new URLSearchParams(location.hash.slice(1)).get("access");
    if (token) {
      history.replaceState(null, "", location.pathname);
      void unlock(token);
    } else void load();
  }, [load, unlock]);
  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const repo = await api<Repository>("", "POST", values);
      location.assign("/dashboard/repositories/" + repo.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel catalog" id="repositories">
      <div className="panel-title">
        <h2>
          <FolderGit2 size={20} /> Repositories
        </h2>
        {items && (
          <button className="button compact" onClick={() => setForm(!form)}>
            {form ? (
              "Close"
            ) : (
              <>
                <Plus size={14} /> Import repository
              </>
            )}
          </button>
        )}
      </div>
      {error && (
        <div role="alert" className="notice">
          {error} <button onClick={load}>Retry</button>
        </div>
      )}
      {locked ? (
        <div className="empty">
          <LockKeyhole />
          <h3>Unlock local workspace</h3>
          <p>
            Open the private sign-in link saved by the launcher, or paste its
            access key here.
          </p>
          <form
            className="unlock-form"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const token = String(new FormData(form).get("token"));
              form.reset();
              void unlock(token);
            }}
          >
            <input
              type="password"
              name="token"
              aria-label="Workspace access key"
              autoComplete="off"
              required
            />
            <button className="button" disabled={busy}>
              Unlock
            </button>
          </form>
        </div>
      ) : !items ? (
        <div className="skeleton" aria-label="Loading repositories" />
      ) : (
        <>
          {form && (
            <form className="import-form" onSubmit={register}>
              <label>
                Local Git directory
                <input
                  name="path"
                  placeholder="Absolute path to your repository"
                  required
                  maxLength={1000}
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
              <p>
                Import authorizes read-only scanning of this directory. DevBrain
                stores metadata and opens eligible files on demand.
              </p>
              <button disabled={busy} className="button primary">
                {busy ? "Registering…" : "Authorize and scan"}
              </button>
            </form>
          )}
          {items.length === 0 ? (
            <div className="empty">
              <FolderGit2 size={32} />
              <h3>No repositories connected</h3>
              <p>Import a local Git directory to build its first index.</p>
              <Link href="/roadmap#milestone-2" className="text-link">
                See the import milestone <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <ul className="repo-list">
              {items.map((r) => (
                <li key={r.id}>
                  <Link href={"/dashboard/repositories/" + r.id}>
                    <FolderGit2 />
                    <div>
                      <strong>{r.name}</strong>
                      <small>{r.description || r.root}</small>
                    </div>
                    <span>
                      <GitBranch size={13} /> {r.branch || "—"}
                    </span>
                    <em>{r.archived ? "Archived" : r.scan_state}</em>
                    <ArrowRight size={15} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
