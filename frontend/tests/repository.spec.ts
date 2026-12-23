import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  rm,
  rename,
  unlink,
} from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";

test.use({ trace: "off" });
test("authorize a disposable repository, inspect source, refresh, recover and remove", async ({
  page,
  request,
}, info) => {
  test.skip(
    process.env.DEVBRAIN_LIVE !== "1",
    "Needs the running authenticated catalog.",
  );
  test.setTimeout(180000);
  const token =
    process.env.DEVBRAIN_TEST_TOKEN ||
    new URL(
      (await readFile(process.env.DEVBRAIN_TEST_LINK_FILE!, "utf8")).trim(),
    ).hash.slice(8);
  const root = await mkdtemp(path.join(os.tmpdir(), "devbrain-orbit-"));
  const base = "http://127.0.0.1:3200",
    headers = { Origin: base };
  let repo = "";
  const write = async (file: string, body: string) => {
    const p = path.join(root, file);
    await mkdir(path.dirname(p), { recursive: true });
    await writeFile(p, body);
  };
  const code = [
    "// <b data-fixture-markup>Source text</b>",
    "export interface Reading {",
    "  sensor: string;",
    "  timestamp: number;",
    "  value: number;",
    "}",
    "",
    "export function latestBySensor(readings: Reading[]) {",
    "  const latest = new Map<string, Reading>();",
    "  for (const reading of readings) {",
    "    const previous = latest.get(reading.sensor);",
    "    if (!previous || reading.timestamp > previous.timestamp) {",
    "      latest.set(reading.sensor, reading);",
    "    }",
    "  }",
    "  return latest;",
    "}",
    "",
  ].join("\n");
  try {
    await write("src/telemetry.ts", code);
    await write(
      "src/quality.ts",
      "export function longFunction() {\n" +
        "  // review fixture\n".repeat(62) +
        "  return 1;\n}\n",
    );
    await write(
      "src/reader.py",
      "\n".repeat(101) +
        "def read_sensor(\n    value: int,\n) -> int:\n    return value\n",
    );
    await write(
      "src/main.ts",
      'export { latestBySensor } from "./telemetry";\n',
    );
    await write("src/theme.css", ":root { color-scheme: light dark; }\n");
    await write("README.md", "# Orbit Ledger\nA small telemetry library.\n");
    await write(
      "package.json",
      JSON.stringify(
        {
          name: "orbit-ledger",
          private: true,
          dependencies: { react: "19.0.0", next: "16.0.0" },
        },
        null,
        2,
      ),
    );
    await write(
      "tests/telemetry.test.ts",
      'import { latestBySensor } from "../src/telemetry";\n',
    );
    await write(".github/workflows/check.yml", "name: Check telemetry\n");
    await write("tsconfig.json", '{"compilerOptions":{"strict":true}}');
    await write(".gitignore", ".runtime/\n.env\n");
    await write(".runtime/cache.py", "pass\n");
    await write(".env", "SYNTHETIC=fixture\n");
    const git = (...args: string[]) =>
      execFileSync(
        "git",
        [
          "-c",
          "core.hooksPath=" + path.join(root, ".git", "no-hooks"),
          "-c",
          "commit.gpgSign=false",
          "-c",
          "user.name=DevBrain Fixture",
          "-c",
          "user.email=fixture@example.invalid",
          ...args,
        ],
        { cwd: root, stdio: "ignore" },
      );
    git("init", "--template=", "-b", "main");
    git("add", "--", ".");
    git("commit", "-m", "Add telemetry aggregation and source fixtures");
    await page.goto("/dashboard");
    await page.getByLabel("Workspace access key").fill(token);
    await page.getByRole("button", { name: "Unlock", exact: true }).click();
    if (info.project.name === "mobile")
      await page.getByRole("button", { name: "Open navigation" }).click();
    await page.getByRole("button", { name: "Select repository" }).click();
    const repositorySearch = page.getByLabel("Search registered repositories");
    await expect(repositorySearch).toBeFocused();
    await repositorySearch.fill(root);
    await expect(
      page.getByText("No registered repositories match."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Import local repository" }).click();
    await expect(page).toHaveURL(/\/dashboard\/repositories$/);
    await expect(page.getByLabel("Local Git directory")).toBeFocused();
    await expect(page.getByLabel("Local Git directory")).toHaveValue(root);
    await page.getByLabel(/^Name/).fill("Orbit Ledger");
    await page
      .getByLabel(/^Description/)
      .fill("A typed telemetry library for field instruments.");
    const [registration] = await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url() === base + "/api/v1/repositories" &&
          response.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Authorize and scan" }).click(),
    ]);
    expect(registration.status()).toBe(201);
    repo = (await registration.json()).id;
    await expect(page).toHaveURL(base + "/dashboard/repositories/" + repo, {
      timeout: 20000,
    });
    await expect(
      page.getByRole("heading", { name: "Orbit Ledger", exact: true }),
    ).toBeVisible();
    const session = page.context().request,
      url = "/api/v1/repositories/" + repo;
    await expect(
      page.getByRole("heading", { name: "Language distribution" }),
    ).toBeVisible({ timeout: 30000 });
    expect((await request.get(url)).status()).toBe(401);
    expect(
      (
        await session.post("/api/v1/repositories", {
          headers,
          data: { path: root },
        })
      ).status(),
    ).toBe(409);
    expect(
      (
        await session.post("/api/v1/repositories", {
          headers,
          data: { path: path.join(root, "src") },
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await session.post(url + "/scans", {
          headers: { Origin: "https://example.invalid" },
        })
      ).status(),
    ).toBe(403);
    const tree = await (await session.get(url + "/tree")).json();
    const assistant = url + "/assistant";
    const knowledge = await session.get(assistant + "/knowledge");
    expect(knowledge.status()).toBe(200);
    const coverage = await knowledge.json();
    expect(coverage.totalChunks).toBeGreaterThan(0);
    expect(coverage).toMatchObject({
      indexedChunks: 0,
      pendingChunks: coverage.totalChunks,
    });
    const unanswered = await session.post(assistant, {
      headers,
      data: { question: "quuxicornzzzz", model: "qwen2.5-coder:1.5b" },
    });
    expect(unanswered.status()).toBe(200);
    const abstention = await unanswered.json();
    expect(abstention).toMatchObject({
      provider: "none",
      evidence: [],
      citations: [],
    });
    const conversations = await session.get(assistant + "/conversations");
    expect(conversations.status()).toBe(200);
    expect(await conversations.json()).toEqual([
      expect.objectContaining({
        id: abstention.conversation_id,
        messages: [
          expect.objectContaining({ role: "user", content: "quuxicornzzzz" }),
          expect.objectContaining({
            role: "assistant",
            content: abstention.answer,
          }),
        ],
      }),
    ]);
    expect(tree.map((f: { path: string }) => f.path)).not.toEqual(
      expect.arrayContaining([".env"]),
    );
    expect(
      tree.some((f: { path: string }) => f.path.startsWith(".runtime")),
    ).toBeFalsy();
    const screenshot = async (name: string) => {
      if (info.project.name === "desktop" && process.env.DEVBRAIN_SCREENSHOTS) {
        await page.setViewportSize({ width: 1440, height: 1000 });
        await mkdir(process.env.DEVBRAIN_SCREENSHOTS, { recursive: true });
        await page.screenshot({
          path: path.join(process.env.DEVBRAIN_SCREENSHOTS, name + ".png"),
          animations: "disabled",
          scale: "css",
          fullPage: true,
        });
      }
    };
    await page.emulateMedia({ colorScheme: "dark" });
    await screenshot("repository-overview");
    await page.getByRole("button", { name: "Explorer", exact: true }).click();
    await page.getByLabel("Search filenames").fill("telemetry.ts");
    await page.getByLabel("Filter by language").selectOption("TypeScript");
    await page
      .getByRole("button", { name: "telemetry.ts", exact: true })
      .click();
    await expect(page.locator(".code-scroll")).toContainText("latestBySensor");
    await expect(page.locator(".code-scroll")).toContainText(
      "<b data-fixture-markup>",
    );
    await expect(
      page.locator(".code-scroll [data-fixture-markup]"),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "File information" }).click();
    await expect(page.locator(".file-details")).toContainText("SHA-256");
    await page.getByLabel("Line", { exact: true }).fill("12");
    await page.getByRole("button", { name: "Go to line" }).click();
    await expect(page.locator(".selected-line")).toHaveAttribute(
      "data-line",
      "12",
    );
    await expect(page.locator(".selected-line")).toBeFocused();
    await expect(
      page.getByRole("button", { name: "Copy citation" }),
    ).toBeEnabled();
    await page.getByRole("button", { name: "File information" }).click();
    await expect(page.getByRole("button", { name: "Copy code" })).toBeEnabled();
    await page.getByLabel("Search filenames").fill("");
    await page.getByLabel("Filter by language").selectOption("");
    await expect(
      page.getByRole("button", { name: "src", exact: true }),
    ).toHaveAttribute("aria-expanded", "true");
    await page.emulateMedia({ colorScheme: "light" });
    await screenshot("source-explorer");
    await page.keyboard.press("Alt+s");
    const symbolQuery = page.getByLabel("Search repository symbols");
    await expect(symbolQuery).toBeFocused();
    await symbolQuery.fill("latestBySensor");
    const symbol = page.getByRole("button", { name: /latestBySensor.*L8/ });
    await symbol.click();
    await expect(page.locator(".selected-line").first()).toHaveAttribute(
      "data-line",
      "8",
    );
    await expect(page.locator(".selected-line").first()).toContainText(
      "export function latestBySensor",
    );
    await expect(page.locator(".symbol-metadata")).toContainText("readings");
    await expect(page.locator("details.file-bindings summary")).toContainText(
      "exports (2)",
    );
    if (info.project.name === "desktop" && process.env.DEVBRAIN_SCREENSHOTS) {
      for (const theme of ["dark", "light"] as const) {
        await page.emulateMedia({
          colorScheme: theme,
          reducedMotion: "reduce",
        });
        for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
          await page.setViewportSize({ width, height: 900 });
          const dimensions = await page.evaluate(() => ({
            view: innerWidth,
            page: document.documentElement.scrollWidth,
            overflowing: Array.from(document.querySelectorAll("body *"))
              .filter((e) => {
                const box = e.getBoundingClientRect();
                return box.right > innerWidth + 1 && !e.closest(".code-scroll");
              })
              .slice(0, 6)
              .map((e) => e.tagName + "." + e.className),
          }));
          expect(
            dimensions.page,
            theme + " at " + width + "px: " + dimensions.overflowing.join(", "),
          ).toBeLessThanOrEqual(dimensions.view);
          if ([375, 1440].includes(width)) {
            const audit = await new AxeBuilder({ page })
              .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
              .analyze();
            expect(
              audit.violations.map((i) => [i.id, i.nodes.map((n) => n.target)]),
            ).toEqual([]);
            await page.screenshot({
              path: path.join(
                process.env.DEVBRAIN_SCREENSHOTS,
                "syntax-" + theme + "-" + width + ".png",
              ),
              fullPage: true,
              scale: "css",
            });
          }
        }
      }
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await symbolQuery.fill("read_sensor");
    await page.getByRole("button", { name: /read_sensor.*L102/ }).click();
    await expect(page.locator(".selected-line").first()).toHaveAttribute(
      "data-line",
      "102",
    );
    await expect(page.locator(".selected-line")).toHaveCount(4);
    await expect(page.locator(".symbol-metadata")).toContainText(
      "Returns · int",
    );
    await symbolQuery.fill("latestBySensor");
    await symbol.click();
    await expect(page.locator(".selected-line").first()).toHaveAttribute(
      "data-line",
      "8",
    );
    await page
      .getByRole("button", { name: "Dependencies", exact: true })
      .click();
    await page.getByLabel("Find dependency file").fill("main.ts");
    await page
      .getByRole("button", { name: "src/main.ts", exact: true })
      .click();
    await expect(page.locator(".dependency-columns")).toContainText(
      "src/telemetry.ts",
    );
    await screenshot("dependency-evidence");
    await screenshot("dependency-evidence");
    await page.getByRole("button", { name: "L1 evidence" }).click();
    await expect(page.locator(".selected-line").first()).toHaveAttribute(
      "data-line",
      "1",
    );
    await page.keyboard.press("Alt+s");
    await symbolQuery.fill("latestBySensor");
    await symbol.click();
    await expect(page.locator(".selected-line").first()).toHaveAttribute(
      "data-line",
      "8",
    );
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await page.getByLabel("Keywords").fill("latest sensor");
    await page.getByLabel("Path contains").fill("telemetry.ts");
    await page
      .getByRole("button", { name: "Search", exact: true })
      .last()
      .click();
    await expect(page.locator(".search-results")).toContainText("telemetry.ts");
    await screenshot("source-search");
    await page
      .locator(".search-results")
      .getByRole("button", { name: /telemetry.ts/ })
      .click();
    await expect(page.locator(".selected-line").first()).toHaveAttribute(
      "data-line",
      "1",
    );
    await page.keyboard.press("Alt+s");
    await symbolQuery.fill("latestBySensor");
    await symbol.click();
    await expect(page.locator(".selected-line").first()).toHaveAttribute(
      "data-line",
      "8",
    );
    await page.getByRole("button", { name: "Quality", exact: true }).click();
    const qualityResult = page.getByRole("button", {
      name: /longFunction.*65 lines/,
    });
    await expect(qualityResult).toBeVisible();
    await screenshot("quality-evidence");
    await qualityResult.click();
    await expect(page.locator(".selected-line").first()).toHaveAttribute(
      "data-line",
      "1",
    );
    await page
      .getByRole("button", { name: "Documentation", exact: true })
      .click();
    await page.getByRole("button", { name: "Generate overview" }).click();
    await expect(page.getByLabel("Markdown draft")).toHaveValue(
      /# Orbit Ledger/,
    );
    const downloaded = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download Markdown" }).click();
    expect((await downloaded).suggestedFilename()).toBe(
      "devbrain-repository-draft.md",
    );
    await page
      .getByRole("button", { name: "Improvements", exact: true })
      .click();
    await page.getByRole("button", { name: "New task", exact: true }).click();
    await page.getByLabel("Task title").fill("Review the long function");
    await page.getByRole("button", { name: "Save task" }).click();
    await page
      .getByRole("button", { name: /Review the long function/ })
      .click();
    await page.getByRole("dialog").getByLabel("Status").selectOption("Done");
    await page.getByRole("button", { name: "Save task" }).click();
    await expect(
      page.getByRole("button", { name: /Review the long function.*Done/ }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: /Review the long function/ })
      .click();
    await page.getByRole("button", { name: "Delete task" }).click();
    await page.getByRole("button", { name: "Confirm task deletion" }).click();
    await expect(
      page.getByText("No matching improvement tasks."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Explorer", exact: true }).click();
    await page.getByRole("button", { name: "Symbols", exact: true }).click();
    await symbolQuery.fill("latestBySensor");
    await symbol.click();
    await expect(page.locator(".selected-line").first()).toHaveAttribute(
      "data-line",
      "8",
    );
    const source = tree.find(
      (f: { path: string }) => f.path === "src/telemetry.ts",
    );
    await write("src/telemetry.ts", code + "// Revised fixture\n");
    await symbol.click();
    await expect(page.locator(".viewer [role=alert]")).toContainText(
      /changed|refresh/i,
    );
    await expect(page.locator(".selected-line")).toHaveCount(0);
    await write("src/added.ts", "export const interval = 30;\n");
    await unlink(path.join(root, "src/theme.css"));
    expect(
      (await session.get(url + "/files/" + source.id + "/content")).status(),
    ).toBe(409);
    async function rescan(state: string) {
      const started = await session.post(url + "/scans", { headers });
      expect(started.status()).toBe(202);
      const { id } = await started.json();
      const statusUrl = url + "/scans/" + id;
      await expect
        .poll(async () => (await (await session.get(statusUrl)).json()).state, {
          timeout: 30000,
        })
        .toBe(state);
      return await (await session.get(statusUrl)).json();
    }
    const diff = await rescan("Completed");
    const saved = await (
      await session.get(url + "/files/" + source.id + "/syntax")
    ).json();
    expect(saved.status).toBe("ok");
    await write("src/telemetry.ts", "export function invalid(");
    await rescan("Completed");
    const broken = await (
      await session.get(url + "/files/" + source.id + "/syntax")
    ).json();
    expect(broken.status).toBe("syntax_error");
    expect(broken.facts).toBeNull();
    expect(
      await (await session.get(url + "/symbols?q=latestBySensor")).json(),
    ).toEqual([]);
    await write("src/telemetry.ts", code + "// Revised fixture\n");
    await rescan("Completed");
    const recovered = await (
      await session.get(url + "/files/" + source.id + "/syntax")
    ).json();
    expect(
      recovered.facts.definitions.some(
        (d: { name: string }) => d.name === "latestBySensor",
      ),
    ).toBeTruthy();
    expect(diff).toMatchObject({
      added: 1,
      modified: 1,
      deleted: 1,
      unchanged: tree.length - 2,
    });
    await rename(
      path.join(root, ".git/HEAD"),
      path.join(root, ".git/HEAD.fixture"),
    );
    await rescan("Failed");
    expect((await (await session.get(url + "/tree")).json()).length).toBe(
      tree.length,
    );
    await rename(
      path.join(root, ".git/HEAD.fixture"),
      path.join(root, ".git/HEAD"),
    );
    await rescan("Completed");
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.getByRole("button", { name: "Archive", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Restore", exact: true }),
    ).toBeVisible();
    expect(
      (await session.get(url + "/files/" + source.id + "/content")).status(),
    ).toBe(409);
    await page.getByRole("button", { name: "Restore", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Archive", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Remove from catalog" }).click();
    await page.getByRole("button", { name: "Confirm removal" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    expect((await session.get(url)).status()).toBe(404);
    const cookie = (await page.context().cookies()).find(
      (c) => c.name === "devbrain_local",
    );
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("Strict");
    expect(cookie?.value).not.toBe(token);
    expect(cookie?.expires).toBeGreaterThan(Date.now() / 1000);
    expect(
      (
        await session.delete("/api/session", {
          headers: { Origin: "https://example.invalid" },
        })
      ).status(),
    ).toBe(403);
    expect((await session.delete("/api/session", { headers })).status()).toBe(
      204,
    );
    expect((await session.get("/api/v1/repositories")).status()).toBe(401);
    expect(
      (
        await request.get("http://127.0.0.1:8180/api/v1/repositories", {
          headers: { Authorization: "Bearer " + cookie?.value },
        })
      ).status(),
    ).toBe(401);
    repo = "";
    expect(await readFile(path.join(root, "src/telemetry.ts"), "utf8")).toBe(
      code + "// Revised fixture\n",
    );
  } finally {
    if (repo)
      await page
        .context()
        .request.delete("/api/v1/repositories/" + repo, { headers });
    if (
      path.dirname(root) === os.tmpdir() &&
      path.basename(root).startsWith("devbrain-orbit-")
    )
      await rm(root, { recursive: true, force: true });
  }
});
