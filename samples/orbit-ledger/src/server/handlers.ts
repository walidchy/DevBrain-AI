import { parseBatch } from "../parser.ts";
import { summarize } from "../report.ts";
import type { Ledger } from "../store/ledger.ts";
import type { Sensor } from "../types.ts";
import { type Route, send } from "./router.ts";

const day = 24 * 60 * 60;

async function text(
  source: AsyncIterable<Uint8Array>,
  limit = 256 * 1024,
): Promise<string> {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of source) {
    size += part.length;
    if (size > limit) throw new Error("The batch is too large.");
    parts.push(part);
  }
  return Buffer.concat(parts).toString("utf8");
}

export function ledgerRoutes(
  ledger: Ledger,
  sensors: Map<string, Sensor>,
): Route[] {
  return [
    {
      method: "GET",
      path: "/health",
      open: true,
      handle: (_, response) => send(response, 200, { ready: true }),
    },
    {
      method: "POST",
      path: "/readings",
      async handle(request, response) {
        const { readings, rejected } = parseBatch(await text(request));
        const stored = await ledger.append(readings);
        send(response, 202, { stored, rejected: Object.fromEntries(rejected) });
      },
    },
    {
      method: "GET",
      path: "/report",
      async handle(_, response) {
        const now = Math.floor(Date.now() / 1000);
        const readings = await ledger.between(now - day, now);
        send(response, 200, summarize(readings, sensors));
      },
    },
  ];
}
