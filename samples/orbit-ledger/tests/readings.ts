import { checksum } from "../src/checksum.ts";
import type { Reading } from "../src/types.ts";

/** One reading every ten minutes, around a slow daily curve. */
export function sampleDay(sensor = "north-mast", from = 1766448000): Reading[] {
  return Array.from({ length: 144 }, (_, index) => ({
    sensor,
    timestamp: from + index * 600,
    value: Number((4 - 5 * Math.cos((index / 144) * 2 * Math.PI)).toFixed(1)),
    unit: "C",
  }));
}

export function toFrame({ sensor, timestamp, value, unit }: Reading): string {
  const body = [sensor, timestamp, value + unit].join(";");
  return body + ";" + checksum(body);
}
