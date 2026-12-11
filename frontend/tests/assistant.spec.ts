import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("assistant retains a failed draft and confirms conversation deletion", async ({
  page,
}, info) => {
  const repo = "00000000-0000-4000-8000-000000000001";
  const id = "00000000-0000-4000-8000-000000000002";
  const question = "How does this repository handle authentication?";
  const answer = "The fixture exposes a session check.";
  const repository = { id: repo, name: "Orbit Ledger", last_scan_at: null };
  const conversation = {
    id,
    title: question,
    model: "fixture-model",
    messages: [],
  };
  let asks = 0;
  let deleted = false;
  await page.route("**/api/v1/repositories**", async (route) => {
    const path = new URL(route.request().url()).pathname.split("/").slice(4);
    const resource = path.slice(1).join("/");
    if (!path.length) return route.fulfill({ json: [repository] });
    if (!resource) return route.fulfill({ json: repository });
    if (resource === "scans" || resource === "assistant/conversations")
      return route.fulfill({
        json: resource === "scans" || deleted ? [] : [conversation],
      });
    if (resource === "syntax")
      return route.fulfill({ json: { runs: [], outcomes: [] } });
    if (resource === "assistant/status")
      return route.fulfill({
        json: {
          available: true,
          models: ["fixture-model"],
          selected: "fixture-model",
        },
      });
    if (resource === "assistant/knowledge")
      return route.fulfill({
        json: {
          model: "fixture-embedding",
          dimensions: 0,
          indexedChunks: 0,
          pendingChunks: 0,
          totalChunks: 0,
        },
      });
    if (resource === "assistant") {
      asks++;
      expect(route.request().postDataJSON().question).toBe(question);
      if (asks === 1)
        return route.fulfill({
          status: 503,
          json: { error: "Provider temporarily unavailable." },
        });
      return route.fulfill({
        json: { answer, conversation_id: id, citations: [], evidence: [] },
      });
    }
    if (
      resource === "assistant/conversations/" + id &&
      route.request().method() === "DELETE"
    ) {
      deleted = true;
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ status: 404 });
  });
  await page.goto("/dashboard/repositories/" + repo);
  await page.getByRole("button", { name: "Assistant", exact: true }).click();
  const field = page.getByRole("textbox", { name: "Question" });
  const ask = page.getByRole("button", { name: "Ask", exact: true });
  await expect(ask).toBeDisabled();
  await page.getByRole("button", { name: question }).last().press("Enter");
  await expect(field).toBeFocused();
  await ask.click();
  await expect(
    page.getByText("Provider temporarily unavailable."),
  ).toBeVisible();
  await expect(field).toHaveValue(question);
  await expect(page.locator(".assistant-message")).toHaveCount(0);
  await ask.click();
  await expect(page.getByText(answer)).toBeVisible();
  await expect(field).toHaveValue("");
  await page
    .getByRole("button", { name: "Delete conversation", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Delete conversation" });
  await expect(
    dialog.getByRole("button", { name: "Keep conversation" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Delete conversation", exact: true }),
  ).toBeFocused();
  expect(deleted).toBe(false);
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await page
    .getByRole("button", { name: "Delete conversation", exact: true })
    .click();
  await dialog.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByText("No saved conversations.")).toBeVisible();
  expect(deleted).toBe(true);
  if (info.project.name === "desktop") {
    for (const theme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        if ([320, 1440].includes(width)) {
          const result = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze();
          expect(result.violations.map((item) => item.id)).toEqual([]);
        }
      }
    }
  }
});
