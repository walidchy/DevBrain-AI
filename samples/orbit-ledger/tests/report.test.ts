import assert from "node:assert/strict";
import { test } from "node:test";
import { calibrate } from "../src/calibration.ts";
import { summarize, toText } from "../src/report.ts";
import { sensors } from "../src/sensors.ts";
import { sampleDay } from "./readings.ts";

test("the gain comes before the offset", () => {
  assert.equal(calibrate(10, { gain: 2, offset: 0.5 }), 20.5);
});

test("a summary uses the calibration of its sensor", () => {
  const [summary] = summarize(sampleDay(), sensors);
  assert.equal(summary!.count, 144);
  assert.ok(Math.abs(summary!.low - -0.3) < 1e-9);
  assert.match(toText([summary!]), /^north-mast/);
});
