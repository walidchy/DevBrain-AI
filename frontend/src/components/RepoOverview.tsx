import {
  ChevronRight,
  FileCode2,
  FolderTree,
  GitCommitHorizontal,
  Layers3,
} from "lucide-react";
import {
  date,
  size,
  type SourceFile,
  type Detection,
  type Stats,
  type Git,
} from "@/lib/catalog";
const source = (f: SourceFile) =>
  !["JSON", "XML", "YAML", "TOML", "Markdown", "Text", "Properties"].includes(
    f.language,
  );
const palettes = [
  "#e98d69",
  "#6eb6af",
  "#c7a45e",
  "#86a3cf",
  "#b092ba",
  "#8fad74",
];
export default function RepoOverview({
  stats,
  files,
  tech,
  git,
  open,
}: {
  stats: Stats;
  files: SourceFile[];
  tech: Detection[];
  git: Git | null;
  open: (f: SourceFile) => void;
}) {
  const langs = Object.entries(stats?.languages ?? {}).sort(
    (a, b) => b[1] - a[1],
  );
  const manifests = files.filter((f) =>
    /(^|\/)(package\.json|pom\.xml|composer\.json|pyproject\.toml|requirements[^/]*\.txt|build\.gradle)$/.test(
      f.path,
    ),
  );
  const signals = [
    ["README", "readme"],
    ["Tests", "tests"],
    ["CI/CD", "ci"],
    ["Configuration", "configuration"],
  ].map(([label, key]) => [label, stats?.structure[key] ?? false] as const);
  return (
    <>
      <div className="metrics">
        {[
          [stats.files, "Indexed files"],
          [stats.source_lines, "Source lines"],
          [size(stats.bytes), "Indexed size"],
          [langs.length, "File languages"],
        ].map(([n, l]) => (
          <div key={l}>
            <small>{l}</small>
            <strong>{typeof n === "number" ? n.toLocaleString() : n}</strong>
          </div>
        ))}
      </div>
      <div className="repo-columns">
        <section>
          <h2>
            <Layers3 /> Language distribution
          </h2>
          <div
            className="lang-bar"
            role="img"
            aria-label={
              "Share of indexed files: " +
              langs
                .map(([language, count]) => language + " " + count)
                .join(", ")
            }
          >
            {langs.map(([l, n], i) => (
              <span
                key={l}
                style={{
                  width: (100 * n) / stats.files + "%",
                  background: palettes[i % 6],
                }}
              />
            ))}
          </div>
          <div className="lang-legend">
            {langs.map(([l, n], i) => (
              <span key={l}>
                <i style={{ background: palettes[i % 6] }} />
                {l} <b>{n}</b>
              </span>
            ))}
          </div>
          <h2>Technology evidence</h2>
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
                          <small>{t.confidence}</small> {t.evidence}
                        </div>
                      ))}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p>No supported technology signatures found.</p>
          )}
        </section>
        <section>
          <h2>
            <FolderTree /> Structure
          </h2>
          <div className="signals">
            {signals.map(([s, p]) => (
              <span key={s}>
                {s} <b>{p ? "Present" : "Unseen"}</b>
              </span>
            ))}
          </div>
          <h3>Dependency manifests</h3>
          {manifests.length ? (
            manifests.map((f) => (
              <button className="file-link" key={f.id} onClick={() => open(f)}>
                <FileCode2 size={14} />
                {f.path}
                <ChevronRight size={13} />
              </button>
            ))
          ) : (
            <p>No indexed manifests.</p>
          )}
          <h3>Largest source files</h3>
          {[...files]
            .filter(source)
            .sort((a, b) => b.size - a.size)
            .slice(0, 5)
            .map((f) => (
              <button className="file-link" key={f.id} onClick={() => open(f)}>
                {f.path}
                <small>{size(f.size)}</small>
              </button>
            ))}
        </section>
      </div>
      <section className="repo-section">
        <h2>
          <GitCommitHorizontal /> Recent first-parent commits
        </h2>
        {git?.history.length ? (
          git.history.map((c) => (
            <div className="commit-row" key={c.hash}>
              <code>{c.hash.slice(0, 9)}</code>
              <span>{c.subject}</span>
              <small>{date(c.date)}</small>
            </div>
          ))
        ) : (
          <p>Commit details unavailable for this revision.</p>
        )}
      </section>
    </>
  );
}
