import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { headers, withSample } from "./sample";

// Needs Ollama with a chat model and the embedding model. Nothing is mocked: the
// answer comes from the model, so the test checks its contract and not its words.
test("a local model answers from the sample and its citation opens", async ({
  page,
}, info) => {
  test.skip(
    process.env.DEVBRAIN_MODEL !== "1" || info.project.name !== "desktop",
    "Needs a running local model.",
  );
  test.setTimeout(600000);
  const pictures = process.env.DEVBRAIN_SCREENSHOTS;
  if (pictures) await mkdir(pictures, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await withSample(page, async (id) => {
    const session = page.context().request;
    const assistant = "/api/v1/repositories/" + id + "/assistant";
    const status = await (await session.get(assistant + "/status")).json();
    expect(status).toMatchObject({ available: true });
    expect(status.models.length).toBeGreaterThan(0);

    await page.goto("/dashboard/repositories/" + id);
    await page
      .getByRole("navigation", { name: "Repository views" })
      .getByRole("button", { name: "Assistant" })
      .click();
    const index = page.locator(".knowledge-status button");
    for (let batch = 0; batch < 12; batch += 1) {
      if ((await index.textContent()) === "Knowledge up to date") break;
      const answered = page.waitForResponse(
        (response) => response.url().endsWith("/assistant/index"),
        { timeout: 120000 },
      );
      await index.click();
      expect((await answered).status()).toBe(200);
      await expect(index).not.toHaveText("Embedding batch…");
    }
    await expect(index).toHaveText("Knowledge up to date");

    for (const question of [
      "How does this repository handle authentication?",
      "Which checks can reject a frame in parseFrame?",
    ]) {
      await page.getByRole("button", { name: "New conversation" }).click();
      await page.getByRole("textbox", { name: "Question" }).fill(question);
      const answered = page.waitForResponse(
        (response) =>
          response.url().endsWith("/assistant") &&
          response.request().method() === "POST",
        { timeout: 180000 },
      );
      await page.getByRole("button", { name: "Ask", exact: true }).click();
      const response = await answered;
      expect(response.status()).toBe(200);
      const answer = await response.json();
      console.log("ANSWER " + JSON.stringify({ question, ...answer }));
      expect(answer.provider).toBe("ollama");
      expect(answer.answer.length).toBeGreaterThan(20);
      expect(answer.evidence.length).toBeGreaterThan(0);
      const retrieved = new Set(
        answer.evidence.map((item: { id: string }) => item.id),
      );
      for (const citation of answer.citations)
        expect(retrieved.has(citation.id)).toBe(true);
      const message = page.locator(".assistant-message.assistant");
      await expect(message).toHaveCount(1);
      if (pictures)
        await page.screenshot({
          path: path.join(
            pictures,
            "answer-" + question.split(" ")[0].toLowerCase() + ".png",
          ),
        });
      if (!answer.citations.length) {
        await expect(message).toContainText("did not cite any sources");
        continue;
      }
      const [first] = answer.citations;
      await message.locator(".assistant-citations button").first().click();
      await expect(page.locator(".selected-line").first()).toHaveAttribute(
        "data-line",
        String(first.startLine),
      );
      await expect(page.locator(".file-breadcrumb")).toContainText(
        first.path.split("/").at(-1),
      );
      await page
        .getByRole("navigation", { name: "Repository views" })
        .getByRole("button", { name: "Assistant" })
        .click();
    }
    const saved = await session.get(assistant + "/conversations", { headers });
    expect((await saved.json()).length).toBe(2);
  });
});
