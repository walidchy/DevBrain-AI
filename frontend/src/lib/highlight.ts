import { createLowlight } from "lowlight";
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import dockerfile from "highlight.js/lib/languages/dockerfile";
import ini from "highlight.js/lib/languages/ini";
import java from "highlight.js/lib/languages/java";
import json from "highlight.js/lib/languages/json";
import markdown from "highlight.js/lib/languages/markdown";
import php from "highlight.js/lib/languages/php";
import powershell from "highlight.js/lib/languages/powershell";
import python from "highlight.js/lib/languages/python";
import scss from "highlight.js/lib/languages/scss";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

const lowlight = createLowlight({
  bash,
  css,
  dockerfile,
  ini,
  java,
  json,
  markdown,
  php,
  powershell,
  python,
  scss,
  sql,
  typescript,
  xml,
  yaml,
});
const grammars: Record<string, string> = {
  TypeScript: "typescript",
  JavaScript: "typescript",
  Python: "python",
  Java: "java",
  PHP: "php",
  CSS: "css",
  SCSS: "scss",
  HTML: "xml",
  XML: "xml",
  Vue: "xml",
  SQL: "sql",
  JSON: "json",
  YAML: "yaml",
  Markdown: "markdown",
  Shell: "bash",
  PowerShell: "powershell",
  TOML: "ini",
  Properties: "ini",
  Dockerfile: "dockerfile",
};

/** A piece of text and the role that colours it. An empty role is plain text. */
export type Token = [text: string, role: string];
type Node = {
  type: string;
  value?: string;
  properties?: { className?: unknown };
  children?: Node[];
};

const roles: [RegExp, string][] = [
  [/hljs-(comment|quote|doctag)/, "comment"],
  [/hljs-(string|regexp|addition|char)/, "string"],
  [/hljs-(number|literal|symbol|bullet)/, "number"],
  [
    /class_|inherited__|hljs-(type|built_in|selector-class|selector-tag|tag|name)/,
    "type",
  ],
  [
    /hljs-(title|section|function|attr|attribute|property|selector-id)/,
    "title",
  ],
  [/hljs-(keyword|meta|selector-pseudo|variable\.language)/, "keyword"],
];

/**
 * Splits source into coloured lines. The grammars return a tree of text nodes
 * and React prints them as text, so nothing in a repository reaches an HTML
 * parser.
 */
export function highlightLines(source: string, language: string): Token[][] {
  const lines: Token[][] = [[]];
  const write = (text: string, role: string) => {
    text.split(/\r\n|\n|\r/).forEach((part, index) => {
      if (index) lines.push([]);
      if (part) lines[lines.length - 1].push([part, role]);
    });
  };
  const grammar = grammars[language];
  if (!grammar || source.length > 200_000) {
    write(source, "");
    return lines;
  }
  const visit = (node: Node, role: string) => {
    if (node.type === "text") return write(node.value ?? "", role);
    const names = Array.isArray(node.properties?.className)
      ? node.properties.className.join(" ")
      : "";
    const own = names && roles.find(([pattern]) => pattern.test(names))?.[1];
    node.children?.forEach((child) => visit(child, own || role));
  };
  visit(lowlight.highlight(grammar, source) as Node, "");
  return lines;
}
