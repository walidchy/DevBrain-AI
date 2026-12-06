import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("public demo, roadmap and guide support keyboards and accessible structure", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await expect(page.locator(".demo-evidence")).toContainText("React");
  await page.getByRole("button", { name: "Source", exact: true }).click();
  await page.getByRole("button", { name: "package.json", exact: true }).click();
  await expect(page.locator(".demo-source")).toContainText("orbit-ledger");
  for (const path of ["/", "/guide", "/roadmap", "/missing-page"]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  }
});

test("command palette restores focus and the locked workspace stays usable", async ({
  page,
}) => {
  await page.goto("/dashboard");
  const trigger = page.getByRole("button", {
    name: "Search workspace",
    exact: true,
  });
  await trigger.focus();
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search workspace" });
  await expect(dialog).toBeVisible();
  const field = dialog.getByRole("textbox");
  await field.fill("nonesuch");
  await expect(dialog).toContainText("No matching destinations");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(
    page.getByRole("heading", { name: "Unlock local workspace" }),
  ).toBeVisible();
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
});

test("repository error states expose recovery actions without server diagnostics", async ({
  page,
}) => {
  const id = "00000000-0000-0000-0000-000000000001";
  await page.route("**/api/v1/repositories/" + id + "/scans", (route) =>
    route.fulfill({ json: [] }),
  );
  for (const [status, title] of [
    [403, "Access denied"],
    [404, "Repository unavailable"],
    [503, "Repository service unavailable"],
  ] as const) {
    await page.route("**/api/v1/repositories/" + id, (route) =>
      route.fulfill({ status, json: { error: "private fixture diagnostic" } }),
    );
    await page.goto("/dashboard/repositories/" + id);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByText("private fixture diagnostic")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Back to workspace" }),
    ).toBeVisible();
    await page.unroute("**/api/v1/repositories/" + id);
  }
});
