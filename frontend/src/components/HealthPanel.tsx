"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";

type Snapshot = { live: boolean; ready: boolean; checkedAt: string };
export default function HealthPanel() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    try {
      const response = await fetch("/api/health", {
        cache: "no-store",
        signal: request.signal,
      });
      const data = await response.json();
      if (
        typeof data.live !== "boolean" ||
        typeof data.ready !== "boolean" ||
        !data.checkedAt
      )
        throw Error();
      setSnapshot(data);
      setError(false);
    } catch {
      if (!request.signal.aborted) {
        setError(true);
        setSnapshot(null);
      }
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
    return () => controller.current?.abort();
  }, [refresh]);
  const status = (value?: boolean) =>
    value === undefined
      ? busy
        ? "Checking"
        : "Unknown"
      : value
        ? "Available"
        : "Unavailable";
  return (
    <section className="panel" id="health">
      <div className="panel-title">
        <h2>
          <Activity size={20} /> Runtime health
        </h2>
        <button className="button compact" disabled={busy} onClick={refresh}>
          <RefreshCw size={14} className={busy ? "spin" : ""} /> Refresh
        </button>
      </div>
      <div aria-live="polite">
        {[
          {
            name: "API liveness",
            detail: "Spring Boot process",
            value: snapshot?.live,
          },
          {
            name: "Database readiness",
            detail: "API and PostgreSQL connection",
            value: snapshot?.ready,
          },
        ].map(({ name, detail, value }) => (
          <div className="health-row" key={name}>
            <div>
              <strong>{name}</strong>
              <small>{detail}</small>
            </div>
            <span
              className={
                "status " + (value === undefined ? "" : value ? "good" : "bad")
              }
            >
              <i />
              {status(value)}
            </span>
          </div>
        ))}
        <p className="checked">
          {error
            ? "Health check could not be read. Refresh to retry."
            : snapshot
              ? "Last checked " +
                new Date(snapshot.checkedAt).toLocaleTimeString()
              : "Contacting the local API…"}
        </p>
      </div>
    </section>
  );
}
