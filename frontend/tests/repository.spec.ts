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
  test.setTimeout(120000);
  const token =
    process.env.DEVBRAIN_TEST_TOKEN ||
    new URL(
      (await readFile(process.env.DEVBRAIN_TEST_LINK_FILE!, "utf8")).trim(),
    ).hash.slice(8);
  const root = await mkdtemp(path.join(os.tmpdir(), "devbrain-orbit-"));
  const base = "http://127.0.0.1:3100",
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
    await page.getByRole("button", { name: "Import repository" }).click();
    await page.getByLabel("Local Git directory").fill(root);
    await page.getByLabel(/^Name/).fill("Orbit Ledger");
    await page
      .getByLabel(/^Description/)
      .fill("A typed telemetry library for field instruments.");
    await page.getByRole("button", { name: "Authorize and scan" }).click();
    await expect(page).toHaveURL(/repositories\/[a-f0-9-]+$/);
    repo = page.url().split("/").at(-1)!;
    const session = page.context().request,
      url = "/api/v1/repositories/" + repo;
    await expect(
      page.getByRole("heading", { name: "Language distribution" }),
    ).toBeVisible();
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
    await page.getByRole("button", { name: "File information" }).click();
    await expect(page.getByRole("button", { name: "Copy code" })).toBeEnabled();
    await page.getByLabel("Search filenames").fill("");
    await page.getByLabel("Filter by language").selectOption("");
    await page.getByRole("button", { name: "src", exact: true }).click();
    await page.emulateMedia({ colorScheme: "light" });
    await screenshot("source-explorer");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    const source = tree.find(
      (f: { path: string }) => f.path === "src/telemetry.ts",
    );
    await write("src/telemetry.ts", code + "// Revised fixture\n");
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
        .poll(async () => (await (await session.get(statusUrl)).json()).state)
        .toBe(state);
      return await (await session.get(statusUrl)).json();
    }
    const diff = await rescan("Completed");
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
