"use client";
import { useEffect, useState, type FormEvent } from "react";
import { ListTodo, Plus, Search } from "lucide-react";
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
  const board = statuses.filter((name) => !status || name === status);
  return (
    <section className="card panel">
      <div className="card-head">
        <h2>
          <ListTodo /> Improvement tasks {rows && <small>{rows.length}</small>}
        </h2>
        <button
          className="button primary"
          onClick={() => {
            fail("");
            edit(blank);
          }}
        >
          <Plus /> New task
        </button>
      </div>
      <div className="panel-tools">
        <label className="search-box">
          <Search />
          <input
            aria-label="Search tasks"
            placeholder="Search tasks"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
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
        <div className="notice">
          <p role="alert">{error}</p>
          <button
            className="button"
            onClick={() => {
              fail("");
              reload((n) => n + 1);
            }}
          >
            Retry
          </button>
        </div>
      ) : !visible ? (
        <div className="skeleton" role="status" aria-label="Loading tasks" />
      ) : !visible.length ? (
        <div className="empty">
          <ListTodo />
          <h3>No matching improvement tasks.</h3>
          <p>
            Keep a note of what you want to change while you read this
            repository.
          </p>
        </div>
      ) : (
        <div className="board card-body" data-columns={board.length}>
          {board.map((name) => {
            const column = visible.filter((t) => t.status === name);
            return (
              <section key={name} data-status={name}>
                <h3>
                  {name} <small>{column.length}</small>
                </h3>
                {column.length ? (
                  <ul>
                    {column.map((t) => (
                      <li key={t.id}>
                        <button
                          onClick={() => {
                            fail("");
                            edit(t);
                          }}
                        >
                          <strong>{t.title}</strong>
                          {t.notes && <span>{t.notes}</span>}
                          <small data-priority={t.priority}>
                            {t.priority} priority · {t.status}
                          </small>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Nothing here yet.</p>
                )}
              </section>
            );
          })}
        </div>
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
              <div className="hero-actions">
                <button
                  className="button"
                  data-dialog-initial-focus
                  onClick={() => setConfirm(false)}
                  disabled={busy}
                >
                  Keep task
                </button>
                <button
                  className="button danger"
                  onClick={() => void change()}
                  disabled={busy}
                >
                  Confirm task deletion
                </button>
              </div>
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
              <div className="field-pair">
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
              </div>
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
