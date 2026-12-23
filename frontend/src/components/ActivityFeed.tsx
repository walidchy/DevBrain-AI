"use client";
import Link from "next/link";
import { History } from "lucide-react";
import { useWorkspace } from "./WorkspaceData";
import { ago, date } from "@/lib/catalog";
export default function ActivityFeed() {
  const { items } = useWorkspace();
  const rows = (items ?? [])
    .filter((r) => r.last_scan_at)
    .sort((a, b) => b.last_scan_at!.localeCompare(a.last_scan_at!))
    .slice(0, 5);
  return (
    <section className="activity card">
      <div className="card-head">
        <h2>
          <History /> Recent indexing activity
        </h2>
      </div>
      <div className="card-body">
        {rows.length ? (
          <ol className="timeline">
            {rows.map((r) => (
              <li key={r.id}>
                <Link prefetch={false} href={"/dashboard/repositories/" + r.id}>
                  {r.name}
                </Link>
                <small title={date(r.last_scan_at)}>
                  Index published · {(r.files ?? 0).toLocaleString("en")}{" "}
                  {r.files === 1 ? "file" : "files"} · {ago(r.last_scan_at)}
                </small>
              </li>
            ))}
          </ol>
        ) : (
          <p>Completed scans appear here when the workspace is unlocked.</p>
        )}
      </div>
    </section>
  );
}
