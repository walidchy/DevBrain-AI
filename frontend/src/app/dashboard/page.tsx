import type { Metadata } from "next";
import RepositoryLibrary from "@/components/RepositoryLibrary";
import HealthPanel from "@/components/HealthPanel";
import ActivityFeed from "@/components/ActivityFeed";
import WorkspaceNumbers from "@/components/WorkspaceNumbers";
export const metadata: Metadata = { title: "Workspace" };
export default function Dashboard() {
  return (
    <main className="workspace-body work-content" id="main">
      <div className="page-heading">
        <h1>Workspace overview</h1>
        <p>Repository indexes and local runtime.</p>
      </div>
      <WorkspaceNumbers />
      <div className="operations">
        <RepositoryLibrary />
        <div>
          <HealthPanel />
          <ActivityFeed />
        </div>
      </div>
    </main>
  );
}
