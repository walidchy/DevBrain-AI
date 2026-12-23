"use client";
import { Clock, Files, FolderGit2, ScanLine } from "lucide-react";
import { active, ago } from "@/lib/catalog";
import Metric from "./Metric";
import { useWorkspace } from "./WorkspaceData";

export default function WorkspaceNumbers() {
  const { items } = useWorkspace();
  if (!items?.length) return null;
  const archived = items.filter((r) => r.archived).length;
  const scanning = items.filter((r) => active(r.scan_state)).length;
  const failed = items.filter((r) => r.scan_state === "Failed").length;
  const indexed = items.filter((r) => r.last_scan_at);
  const latest = indexed.toSorted((a, b) =>
    b.last_scan_at!.localeCompare(a.last_scan_at!),
  )[0];
  return (
    <div className="metrics">
      <Metric
        Icon={FolderGit2}
        label="Registered"
        value={items.length}
        note={archived ? archived + " archived" : "All in use"}
      />
      <Metric
        Icon={Files}
        label="Indexed files"
        value={items
          .reduce((sum, r) => sum + (r.files ?? 0), 0)
          .toLocaleString("en")}
        note={"Across " + indexed.length + " indexes"}
      />
      <Metric
        Icon={ScanLine}
        label="Scans"
        value={scanning ? scanning + " running" : failed || "Settled"}
        note={
          failed ? "Last scan failed" : scanning ? "In progress" : "No failures"
        }
      />
      <Metric
        Icon={Clock}
        label="Last index"
        value={latest ? ago(latest.last_scan_at) : "None yet"}
        note={latest?.name}
      />
    </div>
  );
}
