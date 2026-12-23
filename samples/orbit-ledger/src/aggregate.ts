import type { Reading } from "./types.ts";

export function latestBySensor(readings: Reading[]): Map<string, Reading> {
  const latest = new Map<string, Reading>();
  for (const reading of readings) {
    const previous = latest.get(reading.sensor);
    if (!previous || reading.timestamp > previous.timestamp) {
      latest.set(reading.sensor, reading);
    }
  }
  return latest;
}

export function groupBySensor(readings: Reading[]): Map<string, Reading[]> {
  return Map.groupBy(readings, (reading) => reading.sensor);
}

export function mean(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = values.toSorted((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2
    ? sorted[middle]!
    : (sorted[middle - 1]! + sorted[middle]!) / 2;
}
