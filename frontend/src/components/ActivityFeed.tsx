"use client";
import Link from "next/link";
import { GitCommitHorizontal } from "lucide-react";
import { useWorkspace } from "./WorkspaceData";
import { date } from "@/lib/catalog";
export default function ActivityFeed() {
  const { items } = useWorkspace();
  const rows = (items ?? [])
    .filter((r) => r.last_scan_at)
    .sort((a, b) => b.last_scan_at!.localeCompare(a.last_scan_at!))
    .slice(0, 5);
  return (
    <section className="activity">
      <div className="panel-title">
        <h2>Recent indexing activity</h2>
      </div>
      {rows.length ? (
        <ol>
          {rows.map((r) => (
            <li key={r.id}>
              <GitCommitHorizontal />
              <div>
                <Link prefetch={false} href={"/dashboard/repositories/" + r.id}>
                  {r.name}
                </Link>
                <small>Index published · {date(r.last_scan_at)}</small>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="state-copy">
          Completed scans appear here when the workspace is unlocked.
        </p>
      )}
    </section>
  );
}
