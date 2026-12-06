import Link from "next/link";
import type { Metadata } from "next";
import { Activity, LayoutGrid, Map, Network } from "lucide-react";
import Header from "@/components/Header";
import RepositoryLibrary from "@/components/RepositoryLibrary";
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
          <RepositoryLibrary />
          <HealthPanel />
        </div>
      </main>
    </>
  );
}
