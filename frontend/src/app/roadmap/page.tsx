import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/Header";
export const metadata: Metadata = { title: "Roadmap" };
const milestones = [
  [
    "01–06",
    "Workbench foundation",
    "Launch a local workspace and verify API and database health.",
  ],
  [
    "07–12",
    "Workspace and safe local import",
    "Create a workspace and inventory an approved directory through a read-only importer.",
  ],
  [
    "13–18",
    "Source indexing and syntax",
    "Index safe text, extract symbols and preserve file and line provenance.",
  ],
  [
    "19–24",
    "Architecture explorer",
    "Navigate resolved dependencies, cycles and cited source ranges.",
  ],
  [
    "25–30",
    "Git and GitHub integration",
    "Inspect history and import a permitted GitHub snapshot by immutable revision.",
  ],
  [
    "31–36",
    "Semantic code search",
    "Compare lexical retrieval with a small CPU embedding model and pgvector.",
  ],
  [
    "37–42",
    "Grounded code assistant",
    "Answer from workspace-scoped evidence with verifiable line citations.",
  ],
  [
    "43–48",
    "Quality, security and debt",
    "Triage defensive static findings and track accepted engineering debt.",
  ],
  [
    "49–54",
    "Documentation and evaluation",
    "Draft cited documentation and measure retrieval and answer quality on fixtures.",
  ],
  [
    "55–60",
    "Jobs, observability and release",
    "Verify recovery, isolation, performance and a reproducible local release.",
  ],
];
export default function Roadmap() {
  return (
    <>
      <Header page="roadmap" />
      <main className="wrap roadmap" id="main">
        <Link className="text-link" href="/">
          <ArrowLeft size={15} /> Overview
        </Link>
        <div className="eyebrow">
          <span className="rule" /> DEVELOPMENT ROADMAP
        </div>
        <h1>
          Sixty days of building<span className="accent">.</span>
        </h1>
        <p className="intro">
          Ten working milestones, from a local workbench to a repository-aware
          assistant.
        </p>
        <ol>
          {milestones.map(([days, title, description], i) => (
            <li id={`milestone-${i + 1}`} key={days}>
              <span className="mono quiet">DAYS {days}</span>
              <div>
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
              <span className={i === 0 ? "phase current" : "phase"}>
                {i === 0 ? "Available" : "Planned"}
              </span>
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}
