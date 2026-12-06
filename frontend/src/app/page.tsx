import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Database,
  GitBranch,
  Monitor,
  Network,
} from "lucide-react";
import Header, { Brand } from "@/components/Header";
import StackFigure from "@/components/StackFigure";

const components = [
  {
    Icon: Monitor,
    stack: "Next.js / React",
    name: "Workspace interface",
    body: "Explore the workbench, inspect its architecture, and check the local runtime.",
  },
  {
    Icon: Box,
    stack: "Java / Spring Boot",
    name: "Application core",
    body: "One API owns the engineering workflow, starting with liveness and readiness probes.",
  },
  {
    Icon: Database,
    stack: "PostgreSQL",
    name: "Local data store",
    body: "A dedicated database keeps the foundation on your machine, behind the application core.",
  },
];

export default function Home() {
  return (
    <>
      <Header />
      <main id="main" className="wrap">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="rule" /> REPOSITORY INTELLIGENCE
            </div>
            <h1>
              Understand
              <br />
              your <em>codebase.</em>
            </h1>
            <p className="lead">
              A local-first engineering workbench for exploring software
              architecture, tracing dependencies, and making sense of the code
              you inherit.
            </p>
            <div className="hero-actions">
              <Link className="button primary" href="/dashboard">
                Open workspace <ArrowRight size={17} />
              </Link>
              <Link className="text-link" href="/roadmap">
                View roadmap <ArrowUpRight size={15} />
              </Link>
            </div>
            <div className="release">
              <GitBranch size={14} />
              <span>v0.1.0</span>
              <i /> Local repository intelligence
            </div>
          </div>
          <StackFigure />
        </section>
        <section id="architecture" className="architecture">
          <div className="section-line">
            <span className="eyebrow">
              <span className="rule" /> ARCHITECTURE
            </span>
            <span className="mono quiet">MILESTONE 02 / 10</span>
          </div>
          <h2>
            Inside the foundation<span className="accent">.</span>
          </h2>
          <div className="cards">
            {components.map(({ Icon, name, stack, body }) => (
              <article className="card" key={name}>
                <div className="card-line">
                  <div className="icon-well">
                    <Icon size={21} />
                  </div>
                  <span className="mono quiet">{stack}</span>
                </div>
                <h3>{name}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="wrap foot">
        <Brand />
        <span>
          <Network size={14} /> Local engineering workbench
        </span>
      </footer>
    </>
  );
}
