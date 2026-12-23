import type { SourceFile } from "./catalog";

/** Structured configuration and prose. The scanner leaves them out of source lines too. */
const plain = new Set([
  "JSON",
  "XML",
  "YAML",
  "TOML",
  "Markdown",
  "Text",
  "Properties",
]);
export const isSource = (language: string) => !plain.has(language);

export type Family = {
  name: string;
  color: string;
  files: number;
  lines: number;
  languages: string[];
};

/**
 * The three largest source languages keep a colour of their own. Other source
 * and configuration share two neutral tones, so a chart never needs more hues
 * than a reader can tell apart.
 */
export function families(
  files: Pick<SourceFile, "language" | "lines">[],
): Family[] {
  const totals = new Map<string, { files: number; lines: number }>();
  for (const file of files) {
    const total = totals.get(file.language) ?? { files: 0, lines: 0 };
    total.files += 1;
    total.lines += file.lines;
    totals.set(file.language, total);
  }
  const ranked = [...totals]
    .filter(([language]) => isSource(language))
    .sort((a, b) => b[1].lines - a[1].lines || a[0].localeCompare(b[0]));
  const group = (name: string, color: string, languages: string[]): Family => ({
    name,
    color,
    languages,
    files: languages.reduce((sum, l) => sum + totals.get(l)!.files, 0),
    lines: languages.reduce((sum, l) => sum + totals.get(l)!.lines, 0),
  });
  const named = ranked
    .slice(0, 3)
    .map(([language], index) =>
      group(language, `var(--chart-${index + 1})`, [language]),
    );
  const other = ranked.slice(3).map(([language]) => language);
  const docs = [...totals.keys()].filter((l) => !isSource(l)).sort();
  return [
    ...named,
    group("Other source", "var(--chart-other)", other),
    group("Configuration and docs", "var(--chart-plain)", docs),
  ].filter((family) => family.languages.length);
}

export function colorOf(language: string, list: Family[]): string {
  return (
    list.find((family) => family.languages.includes(language))?.color ??
    "var(--chart-plain)"
  );
}
