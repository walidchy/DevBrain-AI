import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("source search retries and restores the result after inspecting a file", async ({
  page,
}, info) => {
  const repo = "00000000-0000-4000-8000-000000000001";
  const file = {
    id: "00000000-0000-4000-8000-000000000002",
    path: "src/invoice.ts",
    language: "TypeScript",
    size: 64,
    lines: 2,
    hash: "a".repeat(64),
  };
  const repository = { id: repo, name: "Orbit Ledger", last_scan_at: "2026-12-12T12:00:00Z" };
  let requests = 0;

  await page.route("**/api/v1/repositories**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.split("/").slice(4);
    if (!path.length) return route.fulfill({ json: [repository] });
    const resource = path.slice(1).join("/");
    if (resource === "search") {
      requests += 1;
      expect(Object.fromEntries(url.searchParams)).toEqual({
        q: "invoice total",
        path: "src/",
        language: "TypeScript",
      });
      if (requests === 1)
        return route.fulfill({ status: 503, json: { error: "private fixture diagnostic" } });
      return route.fulfill({ json: [{ file_id: file.id, ...file, start_line: 2, end_line: 2, rank: 1 }] });
    }
    const responses: Record<string, unknown> = {
      "": repository,
      scans: [],
      syntax: { runs: [], outcomes: [] },
      statistics: { files: 1, lines: 2, bytes: 64, languages: { TypeScript: 1 }, structure: {}, source_lines: 2 },
      tree: [file],
      technologies: [],
      git: { history: [] },
      ["files/" + file.id + "/syntax"]: { hash: file.hash, facts: null },
      ["files/" + file.id + "/content"]: { hash: file.hash, content: "// Sample invoice\nexport const total = 15;" },
    };
    return Object.hasOwn(responses, resource)
      ? route.fulfill({ json: responses[resource] })
      : route.fulfill({ status: 404 });
  });

  await page.goto("/dashboard/repositories/" + repo);
  const views = page.getByRole("navigation", { name: "Repository views" });
  const tab = views.getByRole("button", { name: "Search", exact: true });
  await tab.click();
  const keywords = page.getByRole("textbox", { name: "Keywords" });
  await keywords.fill("invoice total");
  await page.getByRole("textbox", { name: "Path contains" }).fill("src/");
  await page.getByRole("combobox", { name: "Language" }).selectOption("TypeScript");
  await keywords.press("Enter");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Source search could not load.");
  await expect(page.getByText("private fixture diagnostic")).toHaveCount(0);
  await page.getByRole("button", { name: "Retry last search" }).click();

  const result = page.getByRole("button", { name: /src\/invoice.ts.*L2/ });
  await result.press("Enter");
  await expect(views.getByRole("button", { name: "Explorer", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("Sample invoice", { exact: false }).last()).toBeVisible();
  await tab.press("Enter");
  await expect(keywords).toHaveValue("invoice total");
  await expect(page.getByRole("textbox", { name: "Path contains" })).toHaveValue("src/");
  await expect(result).toBeFocused();
  expect(requests).toBe(2);

  if (info.project.name === "desktop") {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        if (width === 320 || width === 1440) {
          const audit = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze();
          expect(audit.violations.map((violation) => violation.id)).toEqual([]);
        }
      }
    }
  }
});
