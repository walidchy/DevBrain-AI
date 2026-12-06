"""Read one UTF-8 source file from stdin and emit its syntax facts as JSON."""

import ast
import hashlib
import io
import json
import sys
import tokenize
import warnings

# Bound the parser input independently of the larger catalog preview budget.
MAX_BYTES = 64 * 1024
MAX_TOKENS = 2048


def analyze(raw):
    if len(raw) > MAX_BYTES:
        return {"status": "limit_exceeded"}

    digest = hashlib.sha256(raw).hexdigest()
    try:
        source = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        return {"status": "invalid_encoding", "sha256": digest}

    try:
        for count, _ in enumerate(
            tokenize.generate_tokens(io.StringIO(source).readline), 1
        ):
            if count > MAX_TOKENS:
                return {"status": "limit_exceeded", "sha256": digest}
        with warnings.catch_warnings():
            # The parser can include source literals in warnings about valid input.
            warnings.simplefilter("ignore", SyntaxWarning)
            tree = ast.parse(source)
    except (SyntaxError, tokenize.TokenError, ValueError):
        # Parser error messages can quote private source lines.
        return {"status": "syntax_error", "sha256": digest}
    except RecursionError:
        return {"status": "limit_exceeded", "sha256": digest}

    definitions = []
    imports = []
    pending = [(tree, "")]
    while pending:
        node, scope = pending.pop()
        if isinstance(node, (ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
            scope = f"{scope}.{node.name}" if scope else node.name
            kind = {
                ast.ClassDef: "class",
                ast.FunctionDef: "function",
                ast.AsyncFunctionDef: "async_function",
            }[type(node)]
            definitions.append(
                {
                    "name": scope,
                    "kind": kind,
                    "start_line": node.lineno,
                    "end_line": node.end_lineno,
                }
            )
        elif isinstance(node, (ast.Import, ast.ImportFrom)):
            module = None
            if isinstance(node, ast.ImportFrom):
                module = "." * node.level + (node.module or "")
            for alias in node.names:
                imports.append(
                    {
                        "scope": scope,
                        "module": module,
                        "name": alias.name,
                        "alias": alias.asname,
                        "start_line": node.lineno,
                        "end_line": node.end_lineno,
                    }
                )
        pending.extend(
            (child, scope) for child in reversed(list(ast.iter_child_nodes(node)))
        )
    return {
        "status": "ok",
        "sha256": digest,
        "definitions": definitions,
        "imports": imports,
    }


if __name__ == "__main__":
    result = analyze(sys.stdin.buffer.read(MAX_BYTES + 1))
    print(json.dumps(result, separators=(",", ":")))
    sys.exit(0 if result["status"] == "ok" else 1)
