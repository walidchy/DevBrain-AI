import type { Calibration, Reading, Sensor } from "./types.ts";

export const neutral: Calibration = { gain: 1, offset: 0 };

/** Applies the gain first, so an offset is written in the unit of the reading. */
export function calibrate(raw: number, { gain, offset } = neutral): number {
  return raw * gain + offset;
}

export function calibrateAll(
  readings: Reading[],
  sensors: Map<string, Sensor>,
): Reading[] {
  return readings.map((reading) => ({
    ...reading,
    value: calibrate(reading.value, sensors.get(reading.sensor)?.calibration),
  }));
}
