import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Repository, Scan, SourceFile } from "../src/lib/catalog";
import type { FileSyntax } from "../src/lib/syntax";

// The homepage shows a recorded scan of samples/orbit-ledger. This test scans a
// fresh copy and compares the answers. Set DEVBRAIN_RECORD=1 to record again.
const base = "http://127.0.0.1:3200";
const headers = { Origin: base };
const demo = path.join(__dirname, "../src/lib/demo.json");
const sources = path.join(__dirname, "../src/lib/demo-source.json");

type Edge = {
  module: string | null;
  name: string;
  start_line: number;
  state: string;
  target: string | null;
};
type Passage = { path: string; start_line: number; end_line: number };
type Finding = Passage & { name: string; rule: string; observed: number };

async function record(session: APIRequestContext, repository: string) {
  const get = async <T>(resource: string) => {
    const response = await session.get(
      "/api/v1/repositories/" + repository + resource,
    );
    expect(response.status(), resource).toBe(200);
    return (await response.json()) as T;
  };
  const [catalog, stats, stack, tree, syntax, findings, passages] =
    await Promise.all([
      get<Repository>(""),
      get<Record<string, unknown>>("/statistics"),
      get<{ name: string; evidence: string; confidence: string }[]>(
        "/technologies",
      ),
      get<SourceFile[]>("/tree"),
      get<{ metrics: Record<string, unknown> }>("/syntax"),
      get<Finding[]>("/quality"),
      get<Passage[]>("/search?q=" + encodeURIComponent("session cookie")),
    ]);
  const edges = [];
  const contents: Record<string, string> = {};
  for (const file of tree) {
    const { outgoing } = await get<{ outgoing: Edge[] }>(
      "/dependencies/" + file.id,
    );
    const seen = new Map<
      string,
      { names: string[] } & Record<string, unknown>
    >();
    for (const edge of outgoing) {
      const key = edge.start_line + (edge.target ?? edge.module ?? edge.name);
      const known = seen.get(key);
      if (known) known.names.push(edge.name);
      else
        seen.set(key, {
          from: file.path,
          to: edge.target,
          module: edge.module,
          line: edge.start_line,
          state: edge.state,
          names: [edge.name],
        });
    }
    edges.push(...seen.values());
    if (/^(src\/.*\.tsx?|package\.json)$/.test(file.path))
      contents[file.path] = (
        await get<{ content: string }>("/files/" + file.id + "/content")
      ).content;
  }
  const outlined = tree.find((file) => file.path === "src/server/session.ts")!;
  const outline = await get<FileSyntax>("/files/" + outlined.id + "/syntax");
  return {
    demo: {
      name: catalog.name,
      branch: catalog.branch,
      stats,
      stack,
      syntax: syntax.metrics,
      files: tree.map(({ path, language, lines, size }) => ({
        path,
        language,
        lines,
        size,
      })),
      edges,
      outline: {
        path: outlined.path,
        definitions: outline.facts!.definitions.map((definition) => ({
          name: definition.name,
          kind: definition.method ? "method" : definition.kind,
          start_line: definition.start_line,
          end_line: definition.end_line,
          nested: definition.parent !== null,
        })),
      },
      findings: findings.map(
        ({ name, path, start_line, end_line, rule, observed }) => ({
          name,
          path,
          start_line,
          end_line,
          rule,
          observed,
        }),
      ),
      search: {
        query: "session cookie",
        passages: passages.map(({ path, start_line, end_line }) => ({
          path,
          start_line,
          end_line,
        })),
      },
    },
    contents,
  };
}

const live = process.env.DEVBRAIN_LIVE === "1";

/** Imports a fresh copy of the sample, waits for its index and removes it again. */
async function withSample(page: Page, use: (id: string) => Promise<void>) {
  const session = page.context().request;
  const token =
    process.env.DEVBRAIN_TEST_TOKEN ||
    new URL(
      (await readFile(process.env.DEVBRAIN_TEST_LINK_FILE!, "utf8")).trim(),
    ).hash.slice(8);
  const signed = await session.post("/api/session", {
    headers,
    data: { token },
  });
  expect(signed.status()).toBe(200);
  const directory = execFileSync(
    process.execPath,
    [path.join(__dirname, "../../scripts/new-sample.mjs")],
    { encoding: "utf8" },
  ).trim();
  let id = "";
  try {
    const created = await session.post("/api/v1/repositories", {
      headers,
      data: {
        path: directory,
        name: "Orbit Ledger",
        description: "A typed telemetry ledger for field instruments.",
      },
    });
    expect(created.status()).toBe(201);
    id = ((await created.json()) as Repository).id;
    const scans = "/api/v1/repositories/" + id + "/scans";
    await expect
      .poll(
        async () =>
          ((await (await session.get(scans)).json()) as Scan[])[0]?.state,
        { timeout: 60000 },
      )
      .toBe("Completed");
    await use(id);
  } finally {
    if (id) await session.delete("/api/v1/repositories/" + id, { headers });
    if (path.basename(directory).startsWith("orbit-ledger-"))
      await rm(directory, { recursive: true, force: true });
  }
}

test("the homepage demo matches a fresh scan of its sample", async ({
  page,
}, info) => {
  test.skip(
    !live || info.project.name !== "desktop",
    "Needs the running authenticated catalog.",
  );
  test.setTimeout(120000);
  await withSample(page, async (id) => {
    const fresh = await record(page.context().request, id);
    if (process.env.DEVBRAIN_RECORD === "1") {
      await writeFile(demo, JSON.stringify(fresh.demo, null, 2) + "\n");
      await writeFile(sources, JSON.stringify(fresh.contents, null, 2) + "\n");
    }
    expect(fresh.demo).toEqual(JSON.parse(await readFile(demo, "utf8")));
    expect(fresh.contents).toEqual(JSON.parse(await readFile(sources, "utf8")));
  });
});

test("every view of the sample stays readable in both themes", async ({
  page,
}, info) => {
  test.skip(
    !live || info.project.name !== "desktop",
    "Needs the running authenticated catalog.",
  );
  test.setTimeout(240000);
  const pictures = process.env.DEVBRAIN_SCREENSHOTS;
  if (pictures) await mkdir(pictures, { recursive: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await withSample(page, async (id) => {
    const views = page.getByRole("navigation", { name: "Repository views" });
    const steps: [string, () => Promise<void>][] = [
      ["workspace", async () => {}],
      [
        "overview",
        async () => {
          await page.goto("/dashboard/repositories/" + id);
          await expect(
            page.getByRole("heading", { name: "Repository map" }),
          ).toBeVisible();
        },
      ],
      [
        "explorer",
        async () => {
          await page
            .getByRole("button", { name: "src/server/session.ts" })
            .click();
          await expect(page.locator(".code-scroll")).toContainText(
            "class SessionStore",
          );
          await expect(
            page.getByRole("button", { name: "server", exact: true }),
          ).toHaveAttribute("aria-expanded", "true");
        },
      ],
      [
        "dependencies",
        async () => {
          await views.getByRole("button", { name: "Dependencies" }).click();
          await page.getByLabel("Find dependency file").fill("src/report.ts");
          await page
            .getByRole("button", { name: "src/report.ts", exact: true })
            .click();
          await expect(page.locator(".neighbour")).toHaveCount(8);
        },
      ],
      [
        "search",
        async () => {
          await views.getByRole("button", { name: "Search" }).click();
          await page.getByLabel("Keywords").fill("session cookie");
          await page.getByLabel("Keywords").press("Enter");
          await expect(page.locator(".search-results li")).toHaveCount(4);
        },
      ],
      [
        "assistant",
        async () => {
          await views.getByRole("button", { name: "Assistant" }).click();
          await expect(page.locator(".knowledge-status")).toContainText(
            "Knowledge index",
          );
        },
      ],
      [
        "quality",
        async () => {
          await views.getByRole("button", { name: "Quality" }).click();
          await expect(page.locator(".findings li")).toHaveCount(3);
        },
      ],
      [
        "documentation",
        async () => {
          await views.getByRole("button", { name: "Documentation" }).click();
          await page.getByRole("button", { name: "Generate overview" }).click();
          await expect(
            page.getByRole("region", { name: "Draft preview" }),
          ).toContainText("Technology evidence");
        },
      ],
      [
        "improvements",
        async () => {
          await views.getByRole("button", { name: "Improvements" }).click();
          for (const [title, notes, priority, status] of [
            [
              "Split parseFrame into one check per field",
              "It returns from nine places. A list of checks would be easier to read and to test.",
              "High",
              "Open",
            ],
            [
              "Give tracePath an options object",
              "Seven numbers in a row are easy to swap.",
              "Normal",
              "Open",
            ],
            [
              "Keep the raw value beside the calibrated one",
              "docs/calibration.md promises both numbers. The memory ledger keeps one.",
              "High",
              "In progress",
            ],
            [
              "Cover the cookie attributes with a test",
              "session.test.ts checks HttpOnly and SameSite.",
              "Normal",
              "Done",
            ],
          ]) {
            await page.getByRole("button", { name: "New task" }).click();
            await page.getByLabel("Task title").fill(title);
            await page.getByLabel("Notes").fill(notes);
            const dialog = page.getByRole("dialog");
            await dialog.getByLabel("Priority").selectOption(priority);
            await dialog.getByLabel("Status").selectOption(status);
            await page.getByRole("button", { name: "Save task" }).click();
            await expect(
              page.getByRole("button", { name: new RegExp(title) }),
            ).toBeVisible();
          }
        },
      ],
      [
        "history",
        async () => {
          await views.getByRole("button", { name: "Scan history" }).click();
          await expect(page.locator(".scans")).toContainText("41 added");
        },
      ],
      [
        "settings",
        async () => {
          await views.getByRole("button", { name: "Settings" }).click();
        },
      ],
    ];
    await page.goto("/dashboard");
    await expect(
      page.getByRole("link", { name: /Orbit Ledger/ }).first(),
    ).toBeVisible();
    for (const [name, open] of steps) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open();
      for (const colorScheme of ["dark", "light"] as const) {
        await page.emulateMedia({ colorScheme });
        for (const width of [320, 390, 1024, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
            name + " at " + width + " px",
          ).toBeLessThanOrEqual(width);
          if (width === 320 || width === 1024) continue;
          const audit = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze();
          expect(
            audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
            name + " in " + colorScheme + " at " + width + " px",
          ).toEqual([]);
          if (pictures)
            await page.screenshot({
              path: path.join(
                pictures,
                ["view", name, colorScheme, width].join("-") + ".png",
              ),
            });
        }
      }
    }
  });
});
