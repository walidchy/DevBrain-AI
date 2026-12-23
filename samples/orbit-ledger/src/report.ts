import { groupBySensor, latestBySensor, mean } from "./aggregate.ts";
import { findAnomalies } from "./anomaly.ts";
import { calibrateAll } from "./calibration.ts";
import type { Reading, Sensor, SensorSummary } from "./types.ts";
import { format } from "./units.ts";

export function summarize(
  readings: Reading[],
  sensors: Map<string, Sensor>,
): SensorSummary[] {
  const calibrated = calibrateAll(readings, sensors);
  const latest = latestBySensor(calibrated);
  return Array.from(groupBySensor(calibrated), ([sensor, group]) => {
    const values = group.map((reading) => reading.value);
    return {
      sensor,
      count: group.length,
      mean: mean(values),
      low: Math.min(...values),
      high: Math.max(...values),
      last: latest.get(sensor)!,
      anomalies: findAnomalies(group),
    };
  }).toSorted((a, b) => a.sensor.localeCompare(b.sensor));
}

export function toText(summaries: SensorSummary[]): string {
  return summaries
    .map(({ sensor, low, high, last, anomalies }) =>
      [
        sensor.padEnd(16),
        format(last.value, last.unit).padStart(10),
        format(low, last.unit).padStart(10),
        format(high, last.unit).padStart(10),
        anomalies.length ? anomalies.length + " to review" : "steady",
      ].join("  "),
    )
    .join("\n");
}
