import HealthPanel from "@/components/HealthPanel";

export default function HealthPage() {
  return (
    <main className="workspace-body work-content" id="main">
      <div className="page-heading">
        <h1>Runtime health</h1>
        <p>Local web, API and PostgreSQL availability.</p>
      </div>
      <HealthPanel />
    </main>
  );
}
