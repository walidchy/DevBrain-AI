import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBatch, parseFrame } from "../src/parser.ts";
import { sampleDay, toFrame } from "./readings.ts";

test("a frame becomes a reading", () => {
  const [first] = sampleDay();
  assert.deepEqual(parseFrame(toFrame(first!)), { ok: true, reading: first });
});

test("a changed value no longer matches its checksum", () => {
  const frame = toFrame(sampleDay()[0]!).replace("-1C", "-9C");
  const result = parseFrame(frame);
  assert.equal(result.ok ? null : result.reason, "checksum");
});

test("a value outside the range of its unit is dropped", () => {
  const result = parseFrame(toFrame({ ...sampleDay()[0]!, value: 412 }));
  assert.equal(result.ok ? null : result.reason, "range");
});

test("a batch counts what it drops", () => {
  const lines = sampleDay().map(toFrame);
  lines[3] = "not a frame";
  const { readings, rejected } = parseBatch(lines.join("\n") + "\n");
  assert.equal(readings.length, 143);
  assert.deepEqual([...rejected], [["fields", 1]]);
});
