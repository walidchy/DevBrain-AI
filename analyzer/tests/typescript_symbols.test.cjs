const test = require("node:test"),
  assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process"),
  path = require("node:path");
const script = path.join(__dirname, "../typescript_symbols.cjs");
function extract(source, format = "tsx") {
  const run = spawnSync(process.execPath, [script, format], {
    input: source,
    encoding: "utf8",
    timeout: 6000,
  });
  assert.equal(run.stderr, "");
  return JSON.parse(run.stdout);
}
test("interfaces, methods, components, typed parameters and module bindings", () => {
  const source =
    "import {Tag as T} from './types';\r\nexport interface Props { x: number }\r\nexport type ID = string;\r\nexport class Hub { open(x: ID): void {} }\r\nexport const Panel = (props: Props) => <b/>;\r\nexport {Panel as View};";
  const facts = extract(source);
  assert.equal(facts.status, "ok");
  assert.deepEqual(
    facts.definitions.map((x) => [x.name, x.kind, x.start_line]),
    [
      ["Props", "interface", 2],
      ["ID", "type", 3],
      ["Hub", "class", 4],
      ["Hub.open", "method", 4],
      ["Panel", "component", 5],
    ],
  );
  assert.equal(facts.definitions[3].parent, 2);
  assert.equal(facts.definitions[4].parameters[0].annotation, "Props");
  assert.equal(facts.imports[0].alias, "T");
  assert.ok(facts.exports.some((x) => x.alias === "View"));
});
test("JavaScript stays inert and nesting preserves source lines", () => {
  const facts = extract(
    "throw Error('fixture');\nexport function outer(){\n const inner=()=>1;\n}",
    "js",
  );
  assert.equal(facts.definitions[1].name, "outer.inner");
  assert.equal(facts.definitions[0].end_line, 4);
});
test("syntax and oversized input are classified", () => {
  assert.equal(extract("function broken(").status, "syntax_error");
  assert.equal(extract(" ".repeat(65537)).status, "limit_exceeded");
});
