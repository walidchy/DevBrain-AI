import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BookOpen, GitBranch, ShieldCheck } from "lucide-react";
import Header, { Brand } from "@/components/Header";
import StackFigure from "@/components/StackFigure";
import RepositoryDemo from "@/components/RepositoryDemo";
export default function Home() {
  return (
    <>
      <Header />
      <main id="main" className="wrap public-main">
        <section className="product-hero" id="product">
          <div>
            <div className="eyebrow">
              <GitBranch /> Local repository intelligence
            </div>
            <h1>
              Understand
              <br />
              your codebase.
            </h1>
            <p>
              Open a Git working tree, trace its technology stack to the files
              that define it, and inspect source on your own machine.
            </p>
            <div className="hero-actions">
              <Link
                prefetch={false}
                className="button primary"
                href="/dashboard"
              >
                Open workspace <ArrowRight />
              </Link>
              <Link prefetch={false} href="/roadmap" className="text-link">
                View roadmap
              </Link>
            </div>
          </div>
          <RepositoryDemo />
        </section>
        <section className="product-story">
          <div>
            <div className="eyebrow">
              <ShieldCheck /> Read-only exploration
            </div>
            <h2>From a directory to a verified file.</h2>
            <ol className="workflow">
              <li>
                <strong>Authorize a working tree</strong>
                <p>Register the exact Git directory you want to inspect.</p>
              </li>
              <li>
                <strong>Inspect the evidence</strong>
                <p>
                  See manifest declarations, language counts and first-parent
                  commits from the scan.
                </p>
              </li>
              <li>
                <strong>Open current source</strong>
                <p>
                  Preview verifies the indexed hash and reapplies exclusions
                  before displaying a file.
                </p>
              </li>
            </ol>
          </div>
          <figure>
            <Image
              src="/explorer.webp"
              alt="Orbit Ledger in the DevBrain source explorer, with the file tree beside a line-numbered TypeScript file"
              width={1440}
              height={1000}
              sizes="(max-width: 760px) 94vw, 56vw"
            />
            <figcaption>
              Source explorer · Orbit Ledger sample repository
            </figcaption>
          </figure>
        </section>
        <section id="architecture" className="platform-section">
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
      </main>
      <footer className="wrap foot">
        <Brand />
        <Link prefetch={false} href="/guide">
          Operating guide
        </Link>
        <Link prefetch={false} href="/roadmap">
          Roadmap
        </Link>
      </footer>
    </>
  );
}
