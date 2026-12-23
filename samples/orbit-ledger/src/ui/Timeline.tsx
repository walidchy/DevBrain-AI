import type { Anomaly, Reading } from "../types.ts";

/** Turns readings into an SVG path. The scale comes from the caller. */
export function tracePath(
  readings: Reading[],
  from: number,
  to: number,
  low: number,
  high: number,
  width: number,
  height: number,
): string {
  return readings
    .map(({ timestamp, value }, index) => {
      const x = ((timestamp - from) / (to - from)) * width;
      const y = height - ((value - low) / (high - low || 1)) * height;
      return (index ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    })
    .join("");
}

export function Timeline({
  readings,
  anomalies,
}: {
  readings: Reading[];
  anomalies: Anomaly[];
}) {
  const values = readings.map((reading) => reading.value);
  const from = readings[0]?.timestamp ?? 0;
  const to = readings.at(-1)?.timestamp ?? 1;
  const low = Math.min(...values);
  const high = Math.max(...values);
  return (
    <svg className="timeline" viewBox="0 0 640 120" role="img">
      <title>{readings.length + " readings"}</title>
      <path d={tracePath(readings, from, to, low, high, 640, 120)} />
      {anomalies.map(({ reading }) => (
        <circle
          key={reading.timestamp}
          cx={((reading.timestamp - from) / (to - from)) * 640}
          cy={120 - ((reading.value - low) / (high - low || 1)) * 120}
          r="4"
        />
      ))}
    </svg>
  );
}
