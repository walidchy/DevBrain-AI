import { expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import type { Repository, Scan } from "../src/lib/catalog";

export const headers = { Origin: "http://127.0.0.1:3200" };
export const live = process.env.DEVBRAIN_LIVE === "1";

/** Imports a fresh copy of the sample, waits for its index and removes it again. */
export async function withSample(
  page: Page,
  use: (id: string) => Promise<void>,
) {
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
