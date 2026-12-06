"use client";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/catalog";
import { Dialog } from "./Dialog";

type Task = {
  id: string;
  title: string;
  notes: string;
  priority: string;
  status: string;
};
const blank = {
  id: "",
  title: "",
  notes: "",
  priority: "Normal",
  status: "Open",
};
const statuses = ["Open", "In progress", "Done"];
const priorities = ["Low", "Normal", "High"];

export default function Improvements({ repo }: { repo: string }) {
  const base = "/" + repo + "/improvements";
  const [rows, show] = useState<Task[] | null>(null),
    [error, fail] = useState("");
  const [task, edit] = useState<Task | null>(null),
    [confirm, setConfirm] = useState(false);
  const [busy, wait] = useState(false),
    [revision, reload] = useState(0);
  const [query, search] = useState(""),
    [status, filter] = useState("");
  useEffect(() => {
    let current = true;
    api<Task[]>(base)
      .then((v) => {
        if (current) show(v);
      })
      .catch(() => {
        if (current) fail("Task list unavailable.");
      });
    return () => {
      current = false;
    };
  }, [base, revision]);
  async function change(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!task) return;
    wait(true);
    fail("");
    try {
      const body = event
        ? Object.fromEntries(new FormData(event.currentTarget))
        : undefined;
      await api(
        base + (task.id ? "/" + task.id : ""),
        confirm ? "DELETE" : task.id ? "PATCH" : "POST",
        body,
      );
      edit(null);
      setConfirm(false);
      reload((n) => n + 1);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const visible = rows?.filter(
    (r) =>
      (!status || r.status === status) &&
      (r.title + " " + r.notes).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <section className="repo-section architecture-panel">
      <div className="panel-title">
        <h2>Improvement tasks</h2>
        <button
          className="button primary"
          onClick={() => {
            fail("");
            edit(blank);
          }}
        >
          New task
        </button>
      </div>
      <div className="explorer-tools">
        <input
          aria-label="Search tasks"
          placeholder="Search tasks"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Filter task status"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {error && !task ? (
        <p role="alert">
          {error}{" "}
          <button
            className="button"
            onClick={() => {
              fail("");
              reload((n) => n + 1);
            }}
          >
            Retry
          </button>
        </p>
      ) : !visible ? (
        <p role="status">Loading tasks…</p>
      ) : !visible.length ? (
        <p>No matching improvement tasks.</p>
      ) : (
        <ul className="search-results">
          {visible.map((t) => (
            <li key={t.id}>
              <button
                onClick={() => {
                  fail("");
                  edit(t);
                }}
              >
                <strong>{t.title}</strong>
                <small>
                  {t.status} · {t.priority} priority
                </small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {task && (
        <Dialog
          title={
            confirm
              ? "Delete improvement task"
              : task.id
                ? "Edit improvement task"
                : "New improvement task"
          }
          onClose={() => {
            if (!busy) {
              edit(null);
              setConfirm(false);
              fail("");
            }
          }}
        >
          {confirm ? (
            <div className="dialog-body">
              <p>Delete “{task.title}” from this workspace?</p>
              {error && <p role="alert">{error}</p>}
              <button
                className="button"
                onClick={() => setConfirm(false)}
                disabled={busy}
              >
                Keep task
              </button>{" "}
              <button
                className="button danger"
                onClick={() => void change()}
                disabled={busy}
              >
                Confirm task deletion
              </button>
            </div>
          ) : (
            <form className="import-form" onSubmit={change}>
              <label>
                Task title
                <input
                  name="title"
                  defaultValue={task.title}
                  maxLength={160}
                  required
                />
              </label>
              <label>
                Notes
                <textarea
                  name="notes"
                  defaultValue={task.notes}
                  maxLength={4000}
                  rows={4}
                />
              </label>
              <label>
                Status
                <select name="status" defaultValue={task.status}>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Priority
                <select name="priority" defaultValue={task.priority}>
                  {priorities.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              {error && <p role="alert">{error}</p>}
              <footer>
                {task.id && (
                  <button
                    className="button danger"
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirm(true)}
                  >
                    Delete task
                  </button>
                )}
                <button className="button primary" disabled={busy}>
                  {busy ? "Saving…" : "Save task"}
                </button>
              </footer>
            </form>
          )}
        </Dialog>
      )}
    </section>
  );
}
