import Header from "@/components/Header";
import Link from "next/link";
export default function Guide() {
  return (
    <>
      <Header page="guide" />
      <main id="main" className="wrap handbook">
        <div className="eyebrow">Operating guide</div>
        <h1>Using your local workspace</h1>
        <section>
          <h2>Start and unlock</h2>
          <p>
            Run <code>Setup-DevBrainAI.bat</code> from your checkout to build
            the app, then run <code>Start-DevBrainAI.bat</code>. The launcher
            prints the location of your private sign-in link. Open that link in
            your browser to unlock the catalog.
          </p>
        </section>
        <section id="sample">
          <h2>Try a sample repository</h2>
          <p>
            Run <code>{".\\scripts\\New-DevBrainSample.ps1"}</code> in
            PowerShell from the DevBrain checkout. It prints the path of a small
            Git working tree with fictional readings. Import that path and look
            for <code>calibrate</code> in Explorer or open{" "}
            <code>report.ts</code> in Dependencies.
          </p>
        </section>
        <section>
          <h2>Register and scan</h2>
          <p>
            Choose Import repository and enter an absolute path to a local Git
            working tree. Scan history records the observed file counts and any
            failures. A failed refresh preserves the last successful index.
          </p>
        </section>
        <section>
          <h2>Read the evidence</h2>
          <p>
            The overview distinguishes manifest declarations from heuristic
            signatures. Use Explorer to filter filenames, inspect line-numbered
            text and compare its SHA-256 fingerprint. Changed files require a
            refresh.
          </p>
        </section>
        <section>
          <h2>Protect the working tree</h2>
          <p>
            The worker skips excluded directories, binary data and recognized
            secrets. Removing a catalog entry deletes its database records.
            Source files stay on disk.
          </p>
        </section>
        <Link className="button primary" href="/dashboard">
          Open workspace
        </Link>
      </main>
    </>
  );
}
