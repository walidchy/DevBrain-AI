"use strict";
const ts = require("../frontend/node_modules/typescript");
const { createHash } = require("node:crypto");
const MAX_BYTES = 65536;
const kinds = {
  ts: ts.ScriptKind.TS,
  tsx: ts.ScriptKind.TSX,
  js: ts.ScriptKind.JS,
  jsx: ts.ScriptKind.JSX,
};

function analyze(raw, format) {
  const sha256 = createHash("sha256").update(raw).digest("hex");
  const source = new TextDecoder("utf-8", { fatal: true }).decode(raw);
  const file = ts.createSourceFile(
    "input." + format,
    source,
    ts.ScriptTarget.Latest,
    false,
    kinds[format],
  );
  if (file.parseDiagnostics.length) return { sha256, status: "syntax_error" };
  const definitions = [],
    imports = [],
    exports = [];
  const starts = [0];
  for (const match of source.matchAll(/\r\n|\r|\n/g))
    starts.push(match.index + match[0].length);
  function line(position) {
    let low = 0,
      high = starts.length;
    while (low + 1 < high) {
      const mid = Math.floor((low + high) / 2);
      if (starts[mid] <= position) low = mid;
      else high = mid;
    }
    return low + 1;
  }
  const span = (n) => ({
    start_line: line(n.getStart(file)),
    end_line: line(Math.max(n.getStart(file), n.end - 1)),
  });
  const label = (n) => n?.getText(file).slice(0, 256) ?? null;
  const has = (n, kind) => n.modifiers?.some((m) => m.kind === kind);
  function binding(list, n, name, module, alias = null) {
    list.push({ name, module, alias, ...span(n) });
  }
  function visit(n, parent = null) {
    let kind,
      name = label(n.name),
      signature = n;
    if (ts.isClassDeclaration(n)) kind = "class";
    else if (ts.isInterfaceDeclaration(n)) kind = "interface";
    else if (ts.isTypeAliasDeclaration(n)) kind = "type";
    else if (ts.isFunctionDeclaration(n)) kind = "function";
    else if (ts.isMethodDeclaration(n) || ts.isMethodSignature(n))
      kind = "method";
    else if (
      ts.isVariableDeclaration(n) &&
      n.initializer &&
      (ts.isArrowFunction(n.initializer) ||
        ts.isFunctionExpression(n.initializer))
    ) {
      kind = ts.isArrowFunction(n.initializer) ? "arrow" : "function";
      signature = n.initializer;
    }
    if (kind) {
      name ??= "default";
      // A capitalized function declared in a JSX-capable file is a component candidate.
      if (
        (format === "tsx" || format === "jsx") &&
        /^[A-Z]/.test(name) &&
        (kind === "arrow" || kind === "function")
      )
        kind = "component";
      const qualified =
        parent === null ? name : definitions[parent].name + "." + name;
      definitions.push({
        name: qualified,
        kind,
        parent,
        ...span(n),
        parameters: (signature.parameters ?? []).map((p) => ({
          name: label(p.name),
          annotation: label(p.type),
        })),
        returns: label(signature.type),
        decorators: [],
      });
      parent = definitions.length - 1;
    }
    if (ts.isImportDeclaration(n)) {
      const mod = n.moduleSpecifier.text,
        clause = n.importClause;
      if (!clause) binding(imports, n, "(side effect)", mod);
      if (clause?.name) binding(imports, n, "default", mod, clause.name.text);
      const names = clause?.namedBindings;
      if (names && ts.isNamespaceImport(names))
        binding(imports, n, "*", mod, names.name.text);
      else
        for (const e of names?.elements ?? [])
          binding(
            imports,
            n,
            (e.propertyName ?? e.name).text,
            mod,
            e.propertyName ? e.name.text : null,
          );
    } else if (ts.isExportDeclaration(n)) {
      const mod = n.moduleSpecifier?.text ?? null;
      if (n.exportClause && ts.isNamedExports(n.exportClause))
        for (const e of n.exportClause.elements)
          binding(
            exports,
            n,
            (e.propertyName ?? e.name).text,
            mod,
            e.propertyName ? e.name.text : null,
          );
      else binding(exports, n, "*", mod, n.exportClause?.name?.text ?? null);
    } else if (ts.isExportAssignment(n)) binding(exports, n, "default", null);
    else if (has(n, ts.SyntaxKind.ExportKeyword)) {
      if (ts.isVariableStatement(n))
        for (const d of n.declarationList.declarations)
          binding(exports, n, label(d.name), null);
      else
        binding(
          exports,
          n,
          name ?? "default",
          null,
          has(n, ts.SyntaxKind.DefaultKeyword) ? "default" : null,
        );
    }
    ts.forEachChild(n, (child) => visit(child, parent));
  }
  visit(file);
  return {
    status: "ok",
    sha256,
    parser: "typescript/" + ts.version,
    definitions,
    imports,
    exports,
  };
}

async function main() {
  const format = process.argv[2];
  if (!Object.hasOwn(kinds, format)) throw Error();
  let size = 0;
  const chunks = [];
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > MAX_BYTES) return { status: "limit_exceeded" };
    chunks.push(chunk);
  }
  return analyze(Buffer.concat(chunks), format);
}
main()
  .catch(() => ({ status: "limit_exceeded" }))
  .then((result) => {
    process.stdout.write(JSON.stringify(result));
    process.exitCode = result.status === "ok" ? 0 : 1;
  });
