import assert from "node:assert/strict";
import { test } from "node:test";
import { findAnomalies } from "../src/anomaly.ts";
import { sampleDay } from "./readings.ts";

test("a quiet day has no anomaly", () => {
  assert.deepEqual(findAnomalies(sampleDay(), { threshold: 12 }), []);
});

test("a jump is found once", () => {
  const readings = sampleDay();
  readings[80] = { ...readings[80]!, value: 31 };
  const found = findAnomalies(readings, { threshold: 12 });
  assert.equal(found.length, 1);
  assert.equal(found[0]!.reading.value, 31);
});
