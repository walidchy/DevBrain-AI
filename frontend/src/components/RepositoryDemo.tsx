"use client";
import { useState } from "react";
import {
  Braces,
  FileCode2,
  FolderGit2,
  GitBranch,
  ScanLine,
} from "lucide-react";
import demo from "@/lib/demo.json";
export default function RepositoryDemo() {
  const [mode, select] = useState("Source"),
    [path, choose] = useState("src/telemetry.ts");
  const file = demo.files.find((f) => f.path === path)!;
  return (
    <section className="demo" aria-label="Interactive example repository">
      <header>
        <span>
          <FolderGit2 /> {demo.name}
        </span>
        <span>
          <GitBranch /> {demo.branch}
        </span>
      </header>
      <div className="demo-tabs">
        {["Source", "Evidence"].map((m) => (
          <button key={m} aria-pressed={mode === m} onClick={() => select(m)}>
            {m === "Source" ? <FileCode2 /> : <ScanLine />}
            {m}
          </button>
        ))}
      </div>
      {mode === "Source" ? (
        <>
          <div className="demo-files">
            {[...demo.files].reverse().map((f) => (
              <button
                aria-pressed={path === f.path}
                key={f.path}
                onClick={() => choose(f.path)}
              >
                {f.path.split("/").at(-1)}
              </button>
            ))}
          </div>
          <div
            className="demo-source"
            role="region"
            aria-label="Sample source"
            tabIndex={0}
            aria-live="polite"
          >
            {file.content
              .trimEnd()
              .split("\n")
              .map((l, i) => (
                <div key={i}>
                  <i>{i + 1}</i>
                  <code>{l}</code>
                </div>
              ))}
          </div>
        </>
      ) : (
        <div
          className="demo-evidence"
          role="region"
          aria-label="Sample technology evidence"
          tabIndex={0}
        >
          {demo.stack.map((t) => (
            <div key={t.name + t.evidence}>
              <Braces />
              <strong>{t.name}</strong>
              <small>{t.evidence}</small>
            </div>
          ))}
        </div>
      )}
      <footer>
        <span className="live-dot" /> Recorded fixture scan{" "}
        <span>
          {demo.stats.files} files · {demo.revision}
        </span>
      </footer>
    </section>
  );
}
