import { NextRequest } from "next/server";
import {
  localRequest,
  smallBody,
  failure,
  sessionCookie,
} from "@/lib/local-api";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ parts?: string[] }> };
async function forward(req: NextRequest, ctx: Context) {
  if (!localRequest(req)) return failure("Local origin required.", 403);
  const token = req.cookies.get(sessionCookie)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token))
    return failure("Unlock this workspace.", 401);
  const { parts = [] } = await ctx.params;
  if (
    parts.length > 4 ||
    parts.some(
      (p) =>
        !/^([0-9a-f-]{36}|scans|statistics|technologies|tree|git|files|content|syntax|symbols|dependencies|search|quality|improvements|assistant|conversations|status|knowledge|index)$/.test(
          p,
        ),
    )
  )
    return failure("Invalid resource.", 400);
  let body;
  if (
    req.method === "PATCH" ||
    (req.method === "POST" &&
      (!parts.length ||
        parts.at(-1) === "improvements" ||
        parts.at(-1) === "assistant" ||
        parts.at(-1) === "index" ||
        parts.at(-1) === "conversations"))
  ) {
    try {
      body = await smallBody(req);
    } catch {
      return failure("Expected a small JSON request.", 400);
    }
  }
  try {
    const response = await fetch(
      "http://127.0.0.1:8180/api/v1/repositories" +
        (parts.length ? "/" + parts.join("/") : "") +
        (["symbols", "search"].includes(parts.at(-1) ?? "")
          ? "?" +
            new URLSearchParams(
              ["q", "language", "path"].flatMap((key) =>
                req.nextUrl.searchParams.has(key)
                  ? [[key, req.nextUrl.searchParams.get(key)!]]
                  : [],
              ),
            ).toString()
          : ""),
      {
        method: req.method,
        body,
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(
          ["assistant", "index"].includes(parts.at(-1) ?? "") ? 120000 : 15000,
        ),
      },
    );
    return new Response(response.body, {
      status: response.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return failure("Repository service unavailable.", 503);
  }
}
export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
