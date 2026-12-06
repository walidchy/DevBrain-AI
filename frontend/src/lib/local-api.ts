import { NextRequest, NextResponse } from "next/server";

export const sessionCookie = "devbrain_local";
export function localRequest(req: NextRequest) {
  const host = req.headers.get("host");
  if (host !== "127.0.0.1:3100" && host !== "localhost:3100") return false;
  const origin = req.headers.get("origin");
  return req.method === "GET"
    ? !origin || origin === "http://" + host
    : origin === "http://" + host;
}
export function failure(error: string, status: number) {
  return NextResponse.json(
    { error },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
export async function smallBody(req: NextRequest) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    throw Error();
  const reader = req.body?.getReader();
  if (!reader) throw Error();
  const parts: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 8192) {
      await reader.cancel();
      throw Error();
    }
    parts.push(value);
  }
  return Buffer.concat(parts).toString("utf8");
}
