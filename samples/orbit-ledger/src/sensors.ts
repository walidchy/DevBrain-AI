import type { Sensor } from "./types.ts";

const list: Sensor[] = [
  {
    id: "north-mast",
    label: "North mast, air",
    unit: "C",
    calibration: { gain: 1, offset: 0.7 },
  },
  {
    id: "dome",
    label: "Dome, air",
    unit: "C",
    calibration: { gain: 1.02, offset: 0 },
  },
  {
    id: "barometer",
    label: "Barometer",
    unit: "hPa",
    calibration: { gain: 1, offset: -1.5 },
  },
  {
    id: "anemometer",
    label: "Wind at ten metres",
    unit: "m/s",
    calibration: { gain: 0.98, offset: 0 },
  },
];

export const sensors = new Map(list.map((sensor) => [sensor.id, sensor]));
