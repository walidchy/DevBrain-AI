import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  FlaskConical,
  FolderPlus,
  KeyRound,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import Header from "@/components/Header";
export const metadata: Metadata = { title: "Guide" };
export default function Guide() {
  return (
    <>
      <Header page="guide" />
      <main id="main" className="wrap handbook">
        <p className="eyebrow">
          <BookOpen /> Operating guide
        </p>
        <h1>Using your local workspace</h1>
        <section>
          <h2>
            <KeyRound /> Start and unlock
          </h2>
          <p>
            Run <code>Setup-DevBrainAI.bat</code> from your checkout to build
            the app, then run <code>Start-DevBrainAI.bat</code>. The launcher
            prints the location of your private sign-in link. Open that link in
            your browser to unlock the catalog.
          </p>
        </section>
        <section id="sample">
          <h2>
            <FlaskConical /> Try a sample repository
          </h2>
          <p>
            Run <code>{".\\scripts\\New-DevBrainSample.ps1"}</code> in
            PowerShell from the DevBrain checkout. It copies Orbit Ledger, a
            small telemetry project with fictional readings, into a new Git
            working tree and prints its path. Import that path and look for{" "}
            <code>calibrate</code> in Explorer or open <code>report.ts</code> in
            Dependencies.
          </p>
        </section>
        <section>
          <h2>
            <FolderPlus /> Register and scan
          </h2>
          <p>
            Choose Import repository and enter an absolute path to a local Git
            working tree. Scan history records the observed file counts and any
            failures. A failed refresh preserves the last successful index.
          </p>
        </section>
        <section>
          <h2>
            <ScanLine /> Read the evidence
          </h2>
          <p>
            The overview distinguishes manifest declarations from heuristic
            signatures. Use Explorer to filter filenames, inspect line-numbered
            text and compare its SHA-256 fingerprint. Changed files require a
            refresh.
          </p>
        </section>
        <section>
          <h2>
            <ShieldCheck /> Protect the working tree
          </h2>
          <p>
            The worker skips excluded directories, binary data and recognized
            secrets. Removing a catalog entry deletes its database records.
            Source files stay on disk.
          </p>
        </section>
        <Link className="button primary" href="/dashboard">
          Open workspace <ArrowRight />
        </Link>
      </main>
    </>
  );
}
