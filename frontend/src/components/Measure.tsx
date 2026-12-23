import FilePath from "./FilePath";

export type Measured = {
  name: string;
  path: string;
  start_line: number;
  end_line: number;
  rule: string;
  observed: number;
};
const limits: Record<string, { limit: number; unit: string }> = {
  length: { limit: 60, unit: "lines" },
  parameters: { limit: 6, unit: "parameters" },
};

/** One finding with the measured number on a scale that ends at twice its limit. */
export default function Measure({ finding }: { finding: Measured }) {
  const { limit, unit } = limits[finding.rule] ?? limits.length;
  const share = Math.min(1, finding.observed / (limit * 2));
  return (
    <span className="measure">
      <span className="measure-name">
        <strong>{finding.name}</strong>
        <small>
          <FilePath path={finding.path} /> · L{finding.start_line}–
          {finding.end_line}
        </small>
      </span>
      <span className="measure-value">
        <strong>{finding.observed}</strong> {unit}
        <small>review above {limit}</small>
      </span>
      <span className="measure-bar" aria-hidden="true">
        <span style={{ width: share * 100 + "%" }} />
        <i />
      </span>
    </span>
  );
}
