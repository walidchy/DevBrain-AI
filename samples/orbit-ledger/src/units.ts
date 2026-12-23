import type { Unit } from "./types.ts";

const labels: Record<Unit, string> = {
  C: "°C",
  hPa: "hPa",
  "m/s": "m/s",
};

export function isUnit(text: string): text is Unit {
  return text in labels;
}

export function format(value: number, unit: Unit): string {
  const digits = unit === "hPa" ? 0 : 1;
  return value.toFixed(digits) + " " + labels[unit];
}

export function toFahrenheit(celsius: number): number {
  return (celsius * 9) / 5 + 32;
}

export function toKnots(metresPerSecond: number): number {
  return metresPerSecond * 1.943844;
}
