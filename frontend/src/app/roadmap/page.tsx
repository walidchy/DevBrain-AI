import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Map as MapIcon } from "lucide-react";
import Header from "@/components/Header";
export const metadata: Metadata = { title: "Roadmap" };
type State = "Available" | "First slice" | "Planned";
const milestones: [string, string, string, State][] = [
  [
    "01–06",
    "Workbench foundation",
    "Launch a local workspace and verify API and database health.",
    "Available",
  ],
  [
    "07–12",
    "Repository intelligence",
    "Inspect approved Git working trees, index eligible files and preview verified source.",
    "Available",
  ],
  [
    "13–18",
    "Source indexing and syntax",
    "Index safe text, extract symbols and preserve file and line provenance.",
    "Available",
  ],
  [
    "19–24",
    "Architecture explorer",
    "Navigate resolved dependencies, cycles and cited source ranges.",
    "First slice",
  ],
  [
    "25–30",
    "Git and GitHub integration",
    "Inspect history and import a permitted GitHub snapshot by immutable revision.",
    "First slice",
  ],
  [
    "31–36",
    "Semantic code search",
    "Compare lexical retrieval with a small CPU embedding model and pgvector.",
    "First slice",
  ],
  [
    "37–42",
    "Grounded code assistant",
    "Answer from workspace-scoped evidence with verifiable line citations.",
    "First slice",
  ],
  [
    "43–48",
    "Quality, security and debt",
    "Triage defensive static findings and track accepted engineering debt.",
    "First slice",
  ],
  [
    "49–54",
    "Documentation and evaluation",
    "Draft cited documentation and measure retrieval and answer quality on fixtures.",
    "First slice",
  ],
  [
    "55–60",
    "Jobs, observability and release",
    "Verify recovery, isolation, performance and a reproducible local release.",
    "Planned",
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
        <p className="eyebrow">
          <MapIcon /> 60-day project
        </p>
        <h1>Development roadmap</h1>
        <p className="intro">
          Ten working milestones, from a local workbench to a repository-aware
          assistant. A first slice works in the application and has open
          acceptance cases.
        </p>
        <ol>
          {milestones.map(([days, title, description, state], i) => (
            <li id={`milestone-${i + 1}`} key={days}>
              <span className="mono">Days {days}</span>
              <div>
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
              <span className="phase" data-state={state}>
                {state}
              </span>
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}
