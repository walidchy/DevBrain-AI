"use client";
import { useEffect, useRef, useState } from "react";
import { Box, Braces, FunctionSquare } from "lucide-react";
import { api, type SourceFile } from "@/lib/catalog";
import type { FileSyntax, Hit } from "@/lib/syntax";
export default function SymbolPanel({
  repo,
  file,
  syntax,
  problem,
  pick,
}: {
  repo: string;
  file: SourceFile | null;
  syntax: FileSyntax | null;
  problem: string;
  pick: (hit: Hit) => void;
}) {
  const [query, search] = useState(""),
    [results, found] = useState<Hit[] | null>(null),
    [error, fail] = useState("");
  const [attempt, retry] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    field.current?.focus();
  }, []);
  useEffect(() => {
    let current = true;
    found(null);
    fail("");
    const timer = setTimeout(() => {
      if (query.trim())
        api<Hit[]>(
          "/" + repo + "/symbols?q=" + encodeURIComponent(query.trim()),
        )
          .then((list) => {
            if (current) found(list);
          })
          .catch(() => {
            if (current)
              fail("Symbol search could not load.");
          });
    }, 160);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query, repo, attempt]);
  const definitions = syntax?.facts?.definitions ?? [];
  const depth = definitions.map((entry) => {
    let index = entry.parent,
      level = 0;
    while (index !== null) {
      level++;
      index = definitions[index].parent;
    }
    return level;
  });
  const rows = query.trim()
    ? results
    : !file
      ? []
      : definitions.map((s, i) => ({
          ...s,
          file_id: file.id,
          hash: syntax!.hash,
          path: file.path,
          symbol_id: i,
        }));
  return (
    <section className="symbol-panel" aria-label="Symbol navigation">
      <input
        ref={field}
        aria-label="Search repository symbols"
        placeholder="Search repository symbols"
        maxLength={120}
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <p className="symbol-caption">
        {query.trim()
          ? "Repository matches · up to 60"
          : (file?.path ??
            "Search across files or open a file for its outline.")}
      </p>
      {error ? (
        <div className="notice">
          <p role="alert">{error}</p>
          <button
            type="button"
            className="button"
            onClick={() => {
              retry((value) => value + 1);
              field.current?.focus();
            }}
          >
            Retry symbol search
          </button>
        </div>
      ) : !query && problem ? (
        <p role="alert">{problem}</p>
      ) : !rows || (!query && file && !syntax) ? (
        <p role="status">Loading symbols…</p>
      ) : !rows.length ? (
        <p>
          {query
            ? "No matching symbols."
            : syntax && syntax.status !== "ok"
              ? "Outline unavailable · " + syntax.status.replaceAll("_", " ")
              : "No definitions in this selection."}
        </p>
      ) : (
        <ul>
          {rows.map((hit) => {
            const Icon = ["class", "interface"].includes(hit.kind)
              ? Box
              : hit.kind === "type"
                ? Braces
                : FunctionSquare;
            return (
              <li
                key={hit.file_id + ":" + hit.symbol_id}
                style={
                  query
                    ? undefined
                    : {
                        paddingInlineStart:
                          Math.min(4, depth[hit.symbol_id]) * 10,
                      }
                }
              >
                <button
                  title={hit.path + " · " + hit.name}
                  onClick={() => pick(hit)}
                >
                  <Icon aria-hidden="true" size={15} />
                  <span>
                    {hit.name}
                    <small>
                      {query ? hit.path : hit.kind} · L{hit.start_line}–
                      {hit.end_line}
                    </small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
