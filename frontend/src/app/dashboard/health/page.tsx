import type { Metadata } from "next";
import { Network } from "lucide-react";
import HealthPanel from "@/components/HealthPanel";
import StackFigure from "@/components/StackFigure";
export const metadata: Metadata = { title: "Runtime health" };

export default function HealthPage() {
  return (
    <main className="workspace-body work-content" id="main">
      <div className="page-heading">
        <h1>Runtime health</h1>
        <p>Local web, API and PostgreSQL availability.</p>
      </div>
      <div className="health-page">
        <HealthPanel />
        <section className="card">
          <div className="card-head">
            <h2>
              <Network /> Local services
            </h2>
          </div>
          <div className="card-body">
            <StackFigure />
          </div>
        </section>
      </div>
    </main>
  );
}
