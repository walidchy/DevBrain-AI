import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

CLI = Path(__file__).resolve().parents[1] / "python_symbols.py"


def extract(raw, *, cwd=None, success=True):
    run = subprocess.run(
        [sys.executable, "-I", "-B", str(CLI)],
        input=raw,
        capture_output=True,
        cwd=cwd,
        timeout=5,
        check=False,
    )
    if run.returncode != (0 if success else 1) or run.stderr:
        raise AssertionError("Unexpected analyzer exit or diagnostic")
    return json.loads(run.stdout)


class PythonSymbolsTest(unittest.TestCase):
    def test_nested_definitions_keep_unicode_crlf_and_byte_identity(self):
        raw = (
            "class Café:\r\n    @decorator\r\n    async def read(\r\n"
            "        self):\r\n        def inner(): pass\r\n        return inner\r\n"
            "def final(): pass\r\n"
        ).encode("utf-8-sig")
        result = extract(raw)
        self.assertEqual(result["sha256"], hashlib.sha256(raw).hexdigest())
        self.assertEqual(
            [
                (d["name"], d["kind"], d["start_line"], d["end_line"])
                for d in result["definitions"]
            ],
            [
                ("Café", "class", 1, 6),
                ("Café.read", "async_function", 3, 6),
                ("Café.read.inner", "function", 5, 5),
                ("final", "function", 7, 7),
            ],
        )

    def test_imports_preserve_alias_relative_module_scope_and_span(self):
        result = extract(
            b"import os, json as j\ndef load():\n    from .. import (\n"
            b"        data as d,\n    )\n"
        )
        self.assertEqual(
            [
                (
                    i["scope"],
                    i["module"],
                    i["name"],
                    i["alias"],
                    i["start_line"],
                    i["end_line"],
                )
                for i in result["imports"]
            ],
            [
                ("", None, "os", None, 1, 1),
                ("", None, "json", "j", 1, 1),
                ("load", "..", "data", "d", 3, 5),
            ],
        )

    def test_invalid_input_has_no_source_in_diagnostics(self):
        for raw, expected in [
            (b"def private_fixture(\n", "syntax_error"),
            (b"def \xff(): pass", "invalid_encoding"),
        ]:
            with self.subTest(expected=expected):
                self.assertEqual(
                    extract(raw, success=False),
                    {"status": expected, "sha256": hashlib.sha256(raw).hexdigest()},
                )

    def test_valid_source_with_a_parser_warning_returns_only_json(self):
        self.assertEqual(extract(b'x = "\\z"\n')["status"], "ok")

    def test_signature_metadata_and_parent_identity(self):
        raw = b"class Reader:\n    @staticmethod\n    def read(x: int, /, *rest: str, ok: bool, **opts) -> str: pass\n"
        method = extract(raw)["definitions"][1]
        self.assertEqual(method["parent"], 0)
        self.assertTrue(method["method"])
        self.assertEqual(method["decorators"], ["staticmethod"])
        self.assertEqual(method["returns"], "str")
        self.assertEqual([p["kind"] for p in method["parameters"]], ["positional-only","variadic","keyword-only","keywords"])
        self.assertEqual(method["parameters"][0]["annotation"], "int")

    def test_byte_and_token_budgets(self):
        for raw in [b"#" * 65537, b"x=1\n" * 600]:
            with self.subTest(size=len(raw)):
                self.assertEqual(
                    extract(raw, success=False)["status"], "limit_exceeded"
                )

    def test_imports_and_top_level_statements_stay_inert(self):
        with tempfile.TemporaryDirectory() as directory:
            result = extract(
                b"import nonexistent_fixture_module\n"
                b"open('executed', 'w').close()\n",
                cwd=directory,
            )
            self.assertEqual(result["status"], "ok")
            self.assertFalse((Path(directory) / "executed").exists())

    def test_results_repeat_and_edited_bytes_change_the_hash(self):
        raw = b"def f(): return 1\n"
        first = extract(raw)
        self.assertEqual(first, extract(raw))
        self.assertNotEqual(first["sha256"], extract(raw.replace(b"1", b"2"))["sha256"])
