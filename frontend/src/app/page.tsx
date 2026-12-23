import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BookOpen,
  Bot,
  FileCheck2,
  GitBranch,
  MessageSquareText,
  Quote,
  ShieldCheck,
  TextSearch,
} from "lucide-react";
import Header, { Brand } from "@/components/Header";
import HomeViews from "@/components/HomeViews";
import QuickStart from "@/components/QuickStart";
import RepositoryDemo from "@/components/RepositoryDemo";
import StackFigure from "@/components/StackFigure";
import source from "@/lib/demo-source.json";
import { highlightLines } from "@/lib/highlight";

const first = "src/report.ts";
const steps = [
  {
    title: "Authorize a working tree",
    text: "Register the exact Git directory you want to inspect. Nothing outside it is read.",
  },
  {
    title: "Inspect the evidence",
    text: "See manifest declarations, language counts and first-parent commits from the scan.",
  },
  {
    title: "Open current source",
    text: "The preview compares the file with its indexed hash and applies the exclusions again before it shows a line.",
  },
];
const answer = [
  {
    Icon: MessageSquareText,
    title: "Question",
    text: "Asked about one repository",
  },
  {
    Icon: TextSearch,
    title: "Passages",
    text: "Found by words, symbols and embeddings",
  },
  { Icon: Bot, title: "Local model", text: "Ollama on this computer" },
  { Icon: Quote, title: "Citations", text: "Files and lines it names" },
  { Icon: FileCheck2, title: "Source", text: "Opened if the hash still fits" },
];

export default function Home() {
  return (
    <>
      <Header />
      <main id="main" className="public-main">
        <section className="home-hero" id="product">
          <div className="wrap hero-copy">
            <div>
              <p className="eyebrow">
                <GitBranch /> Local repository intelligence
              </p>
              <h1>
                Understand
                <br />
                your codebase.
              </h1>
            </div>
            <div>
              <p>
                Open a Git working tree, follow its imports, and trace every
                fact to the file and line that prove it. It all runs on your own
                machine.
              </p>
              <div className="hero-actions">
                <Link
                  prefetch={false}
                  className="button primary large"
                  href="/dashboard"
                >
                  Open workspace <ArrowRight />
                </Link>
                <Link prefetch={false} href="/roadmap" className="button large">
                  View roadmap
                </Link>
              </div>
            </div>
          </div>
          <div className="wrap">
            <RepositoryDemo
              first={{
                path: first,
                lines: highlightLines(source[first].trimEnd(), "TypeScript"),
              }}
            />
          </div>
        </section>
        <section className="wrap home-section">
          <div className="section-copy">
            <h2>Four ways into a repository</h2>
            <p>
              The sample behind these views is a small telemetry project. It
              ships with DevBrain, so you can import the same one.
            </p>
          </div>
          <HomeViews />
        </section>
        <section className="wrap home-section product-story">
          <div>
            <p className="eyebrow">
              <ShieldCheck /> Read-only exploration
            </p>
            <h2>From a directory to a verified file.</h2>
            <ol className="workflow">
              {steps.map((step) => (
                <li key={step.title}>
                  <strong>{step.title}</strong>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
          <figure>
            <Image
              src="/explorer.webp"
              alt="The outline of session.ts in the source explorer, beside the marked lines of its authenticate method"
              width={2160}
              height={1500}
              sizes="(max-width: 900px) 94vw, 56vw"
            />
            <figcaption>
              Source explorer · Orbit Ledger sample repository
            </figcaption>
          </figure>
        </section>
        <section className="wrap home-section">
          <div className="section-copy">
            <h2>An answer has to name its lines</h2>
            <p>
              The assistant retrieves source first and answers from it. If it
              cites nothing, the interface marks the answer as unverified.
            </p>
          </div>
          <ol className="answer-flow">
            {answer.map(({ Icon, title, text }) => (
              <li key={title}>
                <Icon />
                <strong>{title}</strong>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </section>
        <section
          id="architecture"
          className="wrap home-section platform-section"
        >
          <div>
            <h2>Inside the local runtime</h2>
            <p>
              Three processes share a loopback interface. Select a layer to
              inspect its role.
            </p>
            <Link prefetch={false} className="text-link" href="/guide">
              <BookOpen /> Read the operating guide
            </Link>
          </div>
          <StackFigure />
        </section>
        <section className="wrap home-section start-section card">
          <div>
            <h2>Read your first repository today</h2>
            <p>
              On Windows, setup builds the services and the launcher opens a
              private sign-in link.
            </p>
          </div>
          <QuickStart />
        </section>
      </main>
      <footer className="public-footer">
        <div className="wrap foot">
          <Brand />
          <Link prefetch={false} href="/guide">
            Operating guide
          </Link>
          <Link prefetch={false} href="/roadmap">
            Roadmap
          </Link>
          <a href="https://github.com/walidchy/DevBrain-AI">Source code</a>
        </div>
      </footer>
    </>
  );
}
