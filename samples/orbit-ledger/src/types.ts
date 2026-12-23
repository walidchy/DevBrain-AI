export type Unit = "C" | "hPa" | "m/s";

export interface Reading {
  sensor: string;
  timestamp: number;
  value: number;
  unit: Unit;
}

export interface Calibration {
  gain: number;
  offset: number;
}

export interface Sensor {
  id: string;
  label: string;
  unit: Unit;
  calibration: Calibration;
}

export interface Anomaly {
  reading: Reading;
  score: number;
  expected: number;
}

export interface SensorSummary {
  sensor: string;
  count: number;
  mean: number;
  low: number;
  high: number;
  last: Reading;
  anomalies: Anomaly[];
}
