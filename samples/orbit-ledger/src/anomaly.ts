import { median } from "./aggregate.ts";
import type { Anomaly, Reading } from "./types.ts";
import { SlidingWindow } from "./window.ts";

export interface AnomalyOptions {
  window: number;
  threshold: number;
}

const defaults: AnomalyOptions = { window: 12, threshold: 6 };

/**
 * Compares each reading with the median of the readings before it. The median
 * absolute deviation keeps one bad value from hiding the next one.
 */
export function findAnomalies(
  readings: Reading[],
  options: Partial<AnomalyOptions> = {},
): Anomaly[] {
  const { window, threshold } = { ...defaults, ...options };
  const recent = new SlidingWindow(window);
  const found: Anomaly[] = [];
  for (const reading of readings) {
    if (recent.full) {
      const expected = median(recent.values);
      const spread = median(
        recent.values.map((value) => Math.abs(value - expected)),
      );
      const score = Math.abs(reading.value - expected) / Math.max(spread, 0.05);
      if (score > threshold) found.push({ reading, score, expected });
    }
    recent.push(reading);
  }
  return found;
}
