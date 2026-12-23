import type { ReactNode } from "react";
import {
  Braces,
  Check,
  Files,
  GitCommitHorizontal,
  HardDrive,
  Languages,
  LayoutGrid,
  ListTree,
  Minus,
  ScanLine,
  ShieldCheck,
  Weight,
} from "lucide-react";
import {
  ago,
  date,
  size,
  type SourceFile,
  type Detection,
  type Stats,
  type Git,
} from "@/lib/catalog";
import { colorOf, families, isSource } from "@/lib/languages";
import type { SyntaxSummary as SyntaxData } from "@/lib/syntax";
import FilePath from "./FilePath";
import Metric from "./Metric";
import RepositoryMap from "./RepositoryMap";
import SyntaxSummary from "./SyntaxSummary";

const manifest =
  /(^|\/)(package\.json|pom\.xml|composer\.json|pyproject\.toml|requirements[^/]*\.txt|build\.gradle)$/;
const share = (part: number, whole: number) => {
  const percent = (100 * part) / Math.max(1, whole);
  return (percent > 0 && percent < 1 ? "<1" : Math.round(percent)) + "%";
};

export default function RepoOverview({
  stats,
  files,
  tech,
  git,
  syntax,
  open,
}: {
  stats: Stats;
  files: SourceFile[];
  tech: Detection[];
  git: Git | null;
  syntax: SyntaxData | null;
  open: (f: SourceFile) => void;
}) {
  const list = families(files);
  const lines = new Map<string, number>();
  for (const file of files)
    lines.set(file.language, (lines.get(file.language) ?? 0) + file.lines);
  const linesOf = (language: string) => lines.get(language) ?? 0;
  const languages = Object.entries(stats.languages ?? {}).sort(
    (a, b) => linesOf(b[0]) - linesOf(a[0]) || a[0].localeCompare(b[0]),
  );
  const byPath = new Map(files.map((file) => [file.path, file]));
  const largest = files
    .filter((file) => isSource(file.language))
    .sort((a, b) => b.lines - a.lines)
    .slice(0, 6);
  const signals = [
    ["README", "readme"],
    ["Tests", "tests"],
    ["CI/CD", "ci"],
    ["Configuration", "configuration"],
  ].map(([label, key]) => [label, stats.structure[key] ?? false] as const);
  // A manifest fact starts with the path that proves it. That path opens the file.
  const evidence = (text: string): ReactNode => {
    const [path, ...rest] = text.split(" · ");
    const file = byPath.get(path);
    return file ? (
      <>
        <button className="evidence-link" onClick={() => open(file)}>
          {path}
        </button>
        {rest.length > 0 && <span> · {rest.join(" · ")}</span>}
      </>
    ) : (
      text
    );
  };
  return (
    <div className="overview">
      <div className="metrics">
        <Metric
          Icon={Files}
          label="Indexed files"
          value={stats.files.toLocaleString("en")}
          note={size(stats.bytes) + " of text"}
        />
        <Metric
          Icon={ScanLine}
          label="Source lines"
          value={stats.source_lines.toLocaleString("en")}
          note={stats.lines.toLocaleString("en") + " with docs"}
        />
        <Metric
          Icon={Languages}
          label="File languages"
          value={languages.length}
          note={languages
            .slice(0, 2)
            .map(([name]) => name)
            .join(", ")}
        />
        <Metric
          Icon={Braces}
          label="Definitions"
          value={(syntax?.metrics?.symbols ?? 0).toLocaleString("en")}
          note={
            (syntax?.metrics?.analyzed ?? 0).toLocaleString("en") +
            " parsed files"
          }
        />
      </div>
      <section className="card span-8">
        <div className="card-head">
          <h2>
            <LayoutGrid /> Repository map
          </h2>
          <p>Block size follows the number of lines</p>
        </div>
        <div className="card-body">
          <RepositoryMap
            files={files}
            open={(path) => {
              const file = byPath.get(path);
              if (file) open(file);
            }}
          />
        </div>
      </section>
      <section className="card span-4">
        <div className="card-head">
          <h2>
            <Languages /> Language distribution
          </h2>
        </div>
        <div className="card-body">
          <div
            className="lang-bar"
            role="img"
            aria-label={
              "Share of indexed lines: " +
              list
                .map((f) => f.name + " " + share(f.lines, stats.lines))
                .join(", ")
            }
          >
            {list.map((family) => (
              <span
                key={family.name}
                style={{ flexGrow: family.lines, background: family.color }}
              />
            ))}
          </div>
          <table className="lang-table">
            <caption className="sr-only">Indexed files per language</caption>
            <thead>
              <tr>
                <th>Language</th>
                <th>Files</th>
                <th>Lines</th>
              </tr>
            </thead>
            <tbody>
              {languages.slice(0, 8).map(([name, count]) => (
                <tr key={name}>
                  <th scope="row">
                    <i style={{ background: colorOf(name, list) }} />
                    {name}
                  </th>
                  <td>{count.toLocaleString("en")}</td>
                  <td>{share(linesOf(name), stats.lines)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {languages.length > 8 && (
            <p className="more">And {languages.length - 8} more languages</p>
          )}
        </div>
      </section>
      <section className="card span-7">
        <div className="card-head">
          <h2>
            <ShieldCheck /> Technology evidence
          </h2>
        </div>
        <div className="card-body">
          {tech.length ? (
            <dl className="detections">
              {Array.from(new Set(tech.map((t) => t.name))).map((name) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>
                    {tech
                      .filter((t) => t.name === name)
                      .map((t) => (
                        <div key={t.evidence}>
                          <span>{evidence(t.evidence)}</span>
                          <small data-confidence={t.confidence}>
                            {t.confidence}
                          </small>
                        </div>
                      ))}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p>No supported technology signatures found.</p>
          )}
        </div>
      </section>
      <section className="card span-5">
        <div className="card-head">
          <h2>
            <ListTree /> Structure
          </h2>
        </div>
        <div className="card-body">
          <ul className="signals">
            {signals.map(([name, present]) => (
              <li key={name} data-present={present}>
                {present ? <Check /> : <Minus />}
                <span>
                  {name}
                  <small>{present ? "Present" : "Unseen"}</small>
                </span>
              </li>
            ))}
          </ul>
          <h3>Dependency manifests</h3>
          {files.some((f) => manifest.test(f.path)) ? (
            files
              .filter((f) => manifest.test(f.path))
              .slice(0, 6)
              .map((f) => (
                <button
                  className="file-link"
                  key={f.id}
                  onClick={() => open(f)}
                >
                  <FilePath path={f.path} />
                </button>
              ))
          ) : (
            <p>No indexed manifests.</p>
          )}
        </div>
      </section>
      <section className="card span-7">
        <div className="card-head">
          <h2>
            <Weight /> Largest source files
          </h2>
        </div>
        <div className="card-body">
          {largest.map((f) => (
            <button
              className="file-link file-bar"
              key={f.id}
              onClick={() => open(f)}
            >
              <FilePath path={f.path} />
              <small>
                {f.lines.toLocaleString("en")} lines · {size(f.size)}
              </small>
              <i aria-hidden="true">
                <b
                  style={{
                    width:
                      (100 * f.lines) / Math.max(1, largest[0].lines) + "%",
                    background: colorOf(f.language, list),
                  }}
                />
              </i>
            </button>
          ))}
          {!largest.length && <p>No indexed source files.</p>}
        </div>
      </section>
      {syntax && <SyntaxSummary data={syntax} />}
      <section className="card span-12">
        <div className="card-head">
          <h2>
            <GitCommitHorizontal /> Recent first-parent commits
          </h2>
          {git?.branch && <span className="chip">{git.branch}</span>}
        </div>
        <div className="card-body">
          {git?.history.length ? (
            <ol className="timeline commits">
              {git.history.map((c) => (
                <li key={c.hash}>
                  <span>{c.subject}</span>
                  <code>{c.hash.slice(0, 9)}</code>
                  <small title={date(c.date)}>{ago(c.date)}</small>
                </li>
              ))}
            </ol>
          ) : (
            <p>
              <HardDrive /> Commit details unavailable for this revision.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
