import { verify } from "./checksum.ts";
import type { Reading, Unit } from "./types.ts";
import { isUnit } from "./units.ts";

export type Rejection =
  | "empty"
  | "fields"
  | "checksum"
  | "sensor"
  | "time"
  | "value"
  | "unit"
  | "range";

export type Frame =
  | { ok: true; reading: Reading }
  | { ok: false; reason: Rejection; line: string };

const sensorName = /^[a-z][a-z0-9-]{1,31}$/;
const measurement = /^(-?\d+(?:\.\d+)?)([A-Za-z/]+)$/;

/** What an instrument can plausibly report, in its own unit. */
const ranges: Record<Unit, [low: number, high: number]> = {
  C: [-90, 60],
  hPa: [870, 1085],
  "m/s": [0, 115],
};

/** Reads one line such as `north-mast;1766480400;-3.4C;5b`. */
export function parseFrame(line: string): Frame {
  const text = line.trim();
  if (!text) {
    return { ok: false, reason: "empty", line };
  }

  const cut = text.lastIndexOf(";");
  if (cut < 0) {
    return { ok: false, reason: "fields", line };
  }

  const body = text.slice(0, cut);
  const sum = text.slice(cut + 1);
  if (!verify(body, sum)) {
    return { ok: false, reason: "checksum", line };
  }

  const fields = body.split(";");
  if (fields.length !== 3) {
    return { ok: false, reason: "fields", line };
  }

  const [sensor, time, amount] = fields as [string, string, string];
  if (!sensorName.test(sensor)) {
    return { ok: false, reason: "sensor", line };
  }

  const timestamp = Number(time);
  if (!Number.isSafeInteger(timestamp) || timestamp <= 0) {
    return { ok: false, reason: "time", line };
  }

  // One old logger sends milliseconds. They would land in the year 57,000.
  if (timestamp > 1e11) {
    return { ok: false, reason: "time", line };
  }

  const match = measurement.exec(amount);
  if (!match) {
    return { ok: false, reason: "value", line };
  }

  const value = Number(match[1]);
  if (!Number.isFinite(value)) {
    return { ok: false, reason: "value", line };
  }

  const unit = match[2]!;
  if (!isUnit(unit)) {
    return { ok: false, reason: "unit", line };
  }

  const [low, high] = ranges[unit];
  if (value < low || value > high) {
    return { ok: false, reason: "range", line };
  }

  return {
    ok: true,
    reading: { sensor, timestamp, value, unit },
  };
}

export interface Batch {
  readings: Reading[];
  rejected: Map<Rejection, number>;
}

export function parseBatch(text: string): Batch {
  const readings: Reading[] = [];
  const rejected = new Map<Rejection, number>();
  for (const line of text.split("\n")) {
    const frame = parseFrame(line);
    if (frame.ok) readings.push(frame.reading);
    else if (frame.reason !== "empty")
      rejected.set(frame.reason, (rejected.get(frame.reason) ?? 0) + 1);
  }
  return { readings, rejected };
}
