import { expect, test } from "@playwright/test";

test("inspect the architecture, persist the theme and navigate to the roadmap", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Understand your codebase." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Storage" }).click();
  await expect(page.locator(".runtime-map figcaption")).toContainText(
    "authenticated connections",
  );
  await page.getByRole("button", { name: "Switch color theme" }).click();
  const theme = await page.locator("html").getAttribute("data-theme");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme!);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("link", { name: "View roadmap" }).click();
  await expect(page.locator("main ol li")).toHaveCount(10);
});

test("open the empty workspace and recover from unavailable probes", async ({
  page,
}) => {
  await page.route("**/api/v1/repositories", (route) =>
    route.fulfill({ json: [] }),
  );
  let available = false;
  await page.route("**/api/health", (route) =>
    route.fulfill({
      status: available ? 200 : 503,
      json: { live: true, ready: available, checkedAt: "2026-12-05T12:00:00Z" },
    }),
  );
  await page.goto("/");
  await page.getByRole("link", { name: "Open workspace" }).click();
  await expect(
    page.getByRole("heading", { name: "No repositories connected" }),
  ).toBeVisible();
  await expect(page.getByText("Unavailable", { exact: true })).toBeVisible();
  available = true;
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByText("Available", { exact: true })).toHaveCount(2);
  await page.getByRole("link", { name: "See the import milestone" }).click();
  await expect(page).toHaveURL(/roadmap#milestone-2$/);
});

test("live dashboard checks reach Spring and PostgreSQL", async ({
  page,
  request,
}) => {
  test.skip(
    process.env.DEVBRAIN_LIVE !== "1",
    "Requires the running local stack.",
  );
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ live: true, ready: true });
  expect(response.headers()["cache-control"]).toContain("no-store");
  await page.goto("/dashboard");
  await expect(page.getByText("Available", { exact: true })).toHaveCount(2);
});
