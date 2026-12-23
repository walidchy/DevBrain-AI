// Creates the Orbit Ledger sample as a Git working tree and prints its path.
// The commits belong to the sample. Their dates walk through the last two weeks.
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const steps = [
  ["Describe the frames and the ledger", "README.md", "docs", "package.json", "tsconfig.json", ".gitignore"],
  ["Parse frames and verify their checksum", "src/types.ts", "src/units.ts", "src/checksum.ts", "src/parser.ts", "tests/readings.ts", "tests/parser.test.ts"],
  ["Calibrate each reading with a gain and an offset", "src/calibration.ts", "src/sensors.ts"],
  ["Find anomalies against the median of the last readings", "src/window.ts", "src/aggregate.ts", "src/anomaly.ts", "tests/anomaly.test.ts"],
  ["Keep readings in memory or in PostgreSQL", "src/store", "migrations/001_readings.sql", "compose.yaml"],
  ["Summarize a day per sensor", "src/report.ts", "src/index.ts", "tests/report.test.ts"],
  ["Serve the report to signed-in observers", "src/server", "migrations/002_sessions.sql", "tests/session.test.ts"],
  ["Import a day of frames from Python", "tools", "tests/test_frames.py"],
  ["Draw the dial and the timeline", "src/ui"],
  ["Check the ledger on every push", "."],
];

const source = fileURLToPath(new URL("../samples/orbit-ledger", import.meta.url));
const sample = realpathSync(mkdtempSync(join(tmpdir(), "orbit-ledger-")));
cpSync(source, sample, {
  recursive: true,
  filter: (path) => !/node_modules|__pycache__/.test(path),
});

const git = (args, date) =>
  execFileSync(
    "git",
    [
      "-c", "core.hooksPath=" + join(sample, ".git", "no-hooks"),
      "-c", "core.autocrlf=false",
      "-c", "commit.gpgSign=false",
      "-c", "user.name=Orbit Ledger sample",
      "-c", "user.email=sample@example.invalid",
      ...args,
    ],
    {
      cwd: sample,
      stdio: ["ignore", "ignore", "inherit"],
      env: date
        ? { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }
        : process.env,
    },
  );

git(["init", "--quiet", "--template=", "--initial-branch=main"]);
steps.forEach(([message, ...paths], index) => {
  const age = (steps.length - 1 - index) * 1.4 * 24 * 60 * 60 * 1000;
  git(["add", "--", ...paths]);
  git(["commit", "--quiet", "-m", message], new Date(Date.now() - age).toISOString());
});
console.log(sample);
