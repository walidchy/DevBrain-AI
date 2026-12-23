"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, Box, Database, Monitor, RefreshCw } from "lucide-react";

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
  const tone = (value?: boolean) =>
    value === undefined ? "" : value ? "good" : "bad";
  const chain = [
    { name: "Next.js", state: "good", Icon: Monitor },
    { name: "Spring Boot", state: tone(snapshot?.live), Icon: Box },
    { name: "PostgreSQL", state: tone(snapshot?.ready), Icon: Database },
  ];
  return (
    <section className="health card" id="health">
      <div className="card-head">
        <h2>
          <Activity /> Runtime health
        </h2>
        <button className="button compact" disabled={busy} onClick={refresh}>
          <RefreshCw className={busy ? "spin" : ""} /> Refresh
        </button>
      </div>
      <div className="card-body" aria-live="polite">
        <div className="health-chain" aria-hidden="true">
          {chain.map(({ name, state, Icon }) => (
            <span key={name} data-state={state}>
              <Icon />
              {name}
            </span>
          ))}
        </div>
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
            <span className={"status " + tone(value)}>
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
