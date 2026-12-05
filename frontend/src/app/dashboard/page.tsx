import Link from "next/link";
import type { Metadata } from "next";
import {
  Activity,
  ArrowUpRight,
  FolderGit2,
  LayoutGrid,
  Map,
  Network,
} from "lucide-react";
import Header from "@/components/Header";
import HealthPanel from "@/components/HealthPanel";
export const metadata: Metadata = { title: "Workspace" };

export default function Dashboard() {
  return (
    <>
      <Header page="workspace" />
      <main className="wrap workspace" id="main">
        <aside>
          <div className="eyebrow">WORKBENCH</div>
          <nav aria-label="Workspace navigation">
            <Link aria-current="page" href="/dashboard">
              <LayoutGrid size={16} /> Overview
            </Link>
            <a href="#health">
              <Activity size={16} /> Runtime health
            </a>
            <Link href="/#architecture">
              <Network size={16} /> Architecture
            </Link>
            <Link href="/roadmap">
              <Map size={16} /> Roadmap
            </Link>
          </nav>
        </aside>
        <div className="workspace-body">
          <div className="eyebrow">
            <span className="rule" /> LOCAL WORKSPACE
          </div>
          <h1>
            Workspace overview<span className="accent">.</span>
          </h1>
          <p className="intro">
            Your repository collection and local runtime at a glance.
          </p>
          <HealthPanel />
          <section className="panel">
            <div className="panel-title">
              <h2>
                <FolderGit2 size={20} /> Repositories
              </h2>
              <span className="mono quiet">0 CONNECTED</span>
            </div>
            <div className="empty">
              <FolderGit2 size={32} />
              <h3>No repositories connected</h3>
              <p>Local repository import arrives in milestone two.</p>
              <Link className="text-link" href="/roadmap#milestone-2">
                See the import milestone <ArrowUpRight size={14} />
              </Link>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
