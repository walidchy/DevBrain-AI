"use client";
import { useEffect, useState } from "react";
import { CircleCheck, CircleGauge } from "lucide-react";
import { api, type SourceFile } from "@/lib/catalog";
import Measure, { type Measured } from "./Measure";

type Finding = Measured & { file_id: string; hash: string };
export default function QualityPanel({
  repo,
  files,
  open,
}: {
  repo: string;
  files: SourceFile[];
  open: (file: SourceFile, where: Finding) => void;
}) {
  const [rows, setRows] = useState<Finding[] | null>(null),
    [error, fail] = useState(false),
    [retry, reload] = useState(0);
  const [rule, filter] = useState("");
  useEffect(() => {
    let current = true;
    setRows(null);
    fail(false);
    api<Finding[]>("/" + repo + "/quality")
      .then((v) => {
        if (current) setRows(v);
      })
      .catch(() => {
        if (current) fail(true);
      });
    return () => {
      current = false;
    };
  }, [repo, retry, files]);
  const visible = rows?.filter((row) => !rule || row.rule === rule);
  const count = (name: string) =>
    rows?.filter((row) => row.rule === name).length ?? 0;
  return (
    <section className="card panel">
      <div className="card-head">
        <h2>
          <CircleGauge /> Code quality{" "}
          {rows && <small>{rows.length === 100 ? "100+" : rows.length}</small>}
        </h2>
        <p>
          Parsed functions longer than 60 lines or with more than 6 parameters.
          They are prompts for a review.
        </p>
      </div>
      <div className="panel-tools">
        <select
          aria-label="Quality rule"
          value={rule}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All rules</option>
          <option value="length">Function length ({count("length")})</option>
          <option value="parameters">
            Parameter count ({count("parameters")})
          </option>
        </select>
      </div>
      {error ? (
        <div className="notice">
          <p role="alert">Quality evidence unavailable.</p>
          <button className="button" onClick={() => reload((n) => n + 1)}>
            Retry
          </button>
        </div>
      ) : !visible ? (
        <div
          className="skeleton"
          role="status"
          aria-label="Loading quality evidence"
        />
      ) : !visible.length ? (
        <div className="empty">
          <CircleCheck />
          <h3>Nothing passes a limit</h3>
          <p>
            No matching findings in analyzed source. Review analysis coverage in
            Overview.
          </p>
        </div>
      ) : (
        <ul className="findings card-body">
          {visible.map((row) => {
            const file = files.find(
              (f) => f.id === row.file_id && f.hash === row.hash,
            );
            return (
              <li key={row.rule + row.file_id + row.start_line}>
                <button
                  disabled={!file}
                  onClick={() => file && open(file, row)}
                >
                  <Measure finding={row} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {rows?.length === 100 && (
        <p className="card-body">Showing up to 100 findings.</p>
      )}
    </section>
  );
}
