import { expect, test } from "@playwright/test";
import { highlightLines } from "../src/lib/highlight";
import { colorOf, families } from "../src/lib/languages";
import { squarify } from "../src/lib/treemap";
import demo from "../src/lib/demo.json";
import sources from "../src/lib/demo-source.json";

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "Pure functions run once.");
});

test("highlighting keeps every character of the source", () => {
  const files = Object.entries(sources as Record<string, string>);
  expect(files.length).toBeGreaterThan(15);
  for (const [path, source] of files) {
    const language = demo.files.find((file) => file.path === path)!.language;
    const lines = highlightLines(source, language);
    expect(
      lines.map((tokens) => tokens.map(([text]) => text).join("")).join("\n"),
      path,
    ).toBe(source);
    expect(lines.flat().some(([, role]) => role)).toBe(true);
  }
  const markup = '<img src=x onerror="alert(1)">';
  for (const language of ["HTML", "TypeScript", "Unknown"])
    expect(
      highlightLines(markup + "\r\n" + markup, language).map((tokens) =>
        tokens.map(([text]) => text).join(""),
      ),
    ).toEqual([markup, markup]);
});

test("a comment that spans lines keeps its role on each of them", () => {
  const lines = highlightLines("/* one\n   two */\nconst a = 1;", "TypeScript");
  expect(lines[0][0][1]).toBe("comment");
  expect(lines[1][0][1]).toBe("comment");
  expect(lines[2][0]).toEqual(["const", "keyword"]);
});

test("the map fills its area without an overlap", () => {
  const area = { x: 10, y: 20, width: 300, height: 180 };
  const boxes = squarify(
    [40, 3, 9, 1, 25, 25, 60, 12].map((weight, id) => ({ id, weight })),
    area,
  );
  expect(boxes).toHaveLength(8);
  const covered = boxes.reduce((sum, b) => sum + b.width * b.height, 0);
  expect(covered).toBeCloseTo(300 * 180, 4);
  for (const a of boxes) {
    expect(a.x).toBeGreaterThanOrEqual(10 - 1e-6);
    expect(a.x + a.width).toBeLessThanOrEqual(310 + 1e-6);
    expect(a.y + a.height).toBeLessThanOrEqual(200 + 1e-6);
    for (const b of boxes)
      if (a.id !== b.id)
        expect(
          a.x + a.width <= b.x + 1e-6 ||
            b.x + b.width <= a.x + 1e-6 ||
            a.y + a.height <= b.y + 1e-6 ||
            b.y + b.height <= a.y + 1e-6,
        ).toBe(true);
  }
  expect(squarify([], area)).toEqual([]);
});

test("three source languages have a colour and the rest share two", () => {
  const list = families(
    ["TypeScript", "Python", "CSS", "SQL", "Shell", "Markdown", "JSON"].map(
      (language, index) => ({ language, lines: 700 - index * 100 }),
    ),
  );
  expect(list.map((family) => family.name)).toEqual([
    "TypeScript",
    "Python",
    "CSS",
    "Other source",
    "Configuration and docs",
  ]);
  expect(new Set(list.map((family) => family.color)).size).toBe(5);
  expect(colorOf("SQL", list)).toBe(colorOf("Shell", list));
  expect(colorOf("JSON", list)).toBe(colorOf("Markdown", list));
});
