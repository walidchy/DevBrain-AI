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
  await expect(field).toBeFocused();
  await page.keyboard.type("nonesuch");
  await expect(field).toHaveValue("nonesuch");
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
  const account = page.getByRole("button", { name: "Local account" });
  await account.click();
  const accountDialog = page.getByRole("dialog", { name: "Local account" });
  const key = accountDialog.getByLabel("Workspace access key");
  await expect(key).toBeFocused();
  await key.fill("disposable-test-key");
  await page.keyboard.press("Escape");
  await expect(account).toBeFocused();
  await account.click();
  await expect(key).toHaveValue("");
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

test("legacy workspace links and keyboard navigation open dedicated pages", async ({
  page,
}, info) => {
  await page.goto("/dashboard#repositories");
  await expect(page).toHaveURL(/\/dashboard\/repositories$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Repositories" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Breadcrumb" }),
  ).toContainText("Repositories");

  const mobile = info.project.name === "mobile";
  if (mobile)
    await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(
    page.getByRole("link", { name: "Repositories", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page
    .getByRole("link", { name: "Runtime health", exact: true })
    .press("Enter");
  await expect(page).toHaveURL(/\/dashboard\/health$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Runtime health" }),
  ).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Navigation" })).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/dashboard\/repositories$/);

  await page
    .getByRole("button", { name: "Search workspace", exact: true })
    .click();
  const palette = page.getByRole("dialog", { name: "Search workspace" });
  await palette.getByRole("textbox").fill("runtime health");
  await palette.getByRole("textbox").press("Enter");
  await expect(page).toHaveURL(/\/dashboard\/health$/);
  await expect(palette).toHaveCount(0);
  await page.goto("/dashboard#health");
  await expect(page).toHaveURL(/\/dashboard\/health$/);
});

test("overview import opens the form on the repository page", async ({
  page,
}) => {
  await page.route("**/api/v1/repositories", (route) =>
    route.fulfill({ json: [] }),
  );
  await page.goto("/dashboard");
  await page
    .getByRole("button", { name: "Import repository", exact: true })
    .press("Enter");
  await expect(page).toHaveURL(/\/dashboard\/repositories$/);
  const form = page.getByRole("dialog", { name: "Import repository" });
  await expect(form.getByLabel("Local Git directory")).toBeFocused();
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(result.violations.map((item) => item.id)).toEqual([]);
  }
  await page.keyboard.press("Escape");
  await expect(form).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "No repositories connected" }),
  ).toBeVisible();
});
