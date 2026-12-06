import { chromium } from "playwright";
import fs from "node:fs";
import Axe from "@axe-core/playwright";
(async () => {
  const b = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL }),
    base = "http://127.0.0.1:3100",
    fixture = { id: process.env.DEVBRAIN_REVIEW_REPO },
    link = fs.readFileSync(process.env.DEVBRAIN_TEST_LINK_FILE, "utf8").trim();
  let count = 0;
  const issues = [],
    a11y = [];
  const ctx = await b.newContext({ reducedMotion: "reduce" }),
    p = await ctx.newPage();
  for (const theme of ["dark", "light"]) {
    await p.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    const inspect = async (name) => {
      for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
        await p.setViewportSize({ width, height: 880 });
        await p.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(r)),
            ),
        );
        const overflow = await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        );
        if (overflow)
          issues.push({
            name,
            width,
            theme,
            items: await p.evaluate(() =>
              [...document.querySelectorAll("body *")]
                .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
                .slice(0, 6)
                .map((e) => e.tagName + "." + e.className),
            ),
          });
        count++;
        if ([320, 1440].includes(width)) {
          const v = (
            await new Axe({ page: p })
              .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
              .analyze()
          ).violations;
          for (const x of v)
            a11y.push({
              theme,
              width,
              name,
              id: x.id,
              nodes: x.nodes.slice(0, 3).map((n) => n.target),
            });
        }
      }
    };
    await ctx.clearCookies();
    for (const route of [
      "/",
      "/guide",
      "/roadmap",
      "/missing-page",
      "/dashboard",
    ]) {
      await p.goto(base + route);
      await inspect(route);
    }
    await p.goto("about:blank");
    await p.goto(link);
    await p
      .getByRole("button", { name: "Import repository", exact: true })
      .waitFor();
    await inspect("library");
    await p
      .getByRole("button", { name: "Import repository", exact: true })
      .click();
    await inspect("registration");
    await p.keyboard.press("Escape");
    await p.goto(base + "/dashboard/repositories/" + fixture.id);
    await p.getByRole("heading", { name: "Language distribution" }).waitFor();
    await inspect("repository");
    for (const tab of ["Explorer", "Scan history", "Settings"]) {
      await p.getByRole("button", { name: tab, exact: true }).first().click();
      if (tab === "Explorer") {
        await p.getByLabel("Search filenames").fill("telemetry.ts");
        await p
          .getByRole("button", { name: "telemetry.ts", exact: true })
          .click();
        await p.locator(".code-scroll").waitFor();
      }
      await inspect(tab);
    }
    console.log(
      theme,
      count,
      "layout issues",
      issues.length,
      "a11y",
      a11y.length,
    );
  }
  if (process.env.DEVBRAIN_REVIEW_RESULT)
    fs.writeFileSync(
      process.env.DEVBRAIN_REVIEW_RESULT,
      JSON.stringify({ count, issues, a11y }, null, 2),
    );
  console.log(JSON.stringify({ count, issues, a11y }).slice(0, 6000));
  await b.close();
  if (issues.length || a11y.length) process.exitCode = 1;
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
