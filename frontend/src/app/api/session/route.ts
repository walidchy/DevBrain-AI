import { NextRequest, NextResponse } from "next/server";
import {
  localRequest,
  smallBody,
  failure,
  sessionCookie,
} from "@/lib/local-api";

export async function DELETE(req: NextRequest) {
  if (!localRequest(req)) return failure("Local origin required.", 403);
  const token = req.cookies.get(sessionCookie)?.value;
  if (token) {
    try {
      const revoked = await fetch("http://127.0.0.1:8180/api/v1/session", {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
      if (!revoked.ok && revoked.status !== 401)
        return failure("Could not lock the session. Retry.", 503);
    } catch {
      return failure("Could not lock the session. Retry.", 503);
    }
  }
  const response = new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
  response.cookies.set(sessionCookie, "", {
    httpOnly: true,
    sameSite: "strict",
    path: "/api",
    maxAge: 0,
  });
  return response;
}

export async function POST(req: NextRequest) {
  if (!localRequest(req)) return failure("Local origin required.", 403);
  let token;
  try {
    token = JSON.parse(await smallBody(req)).token;
  } catch {
    return failure("Invalid sign-in request.", 400);
  }
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token))
    return failure("Invalid workspace key.", 401);
  try {
    const check = await fetch("http://127.0.0.1:8180/api/v1/session", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (!check.ok)
      return failure(
        check.status === 401
          ? "Workspace key expired or incorrect."
          : "Repository service unavailable.",
        check.status === 401 ? 401 : 503,
      );
    const grant = (await check.json()) as {
      session: string;
      expires_in: number;
    };
    const response = NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
    response.cookies.set(sessionCookie, grant.session, {
      httpOnly: true,
      sameSite: "strict",
      path: "/api",
      maxAge: grant.expires_in,
    });
    return response;
  } catch {
    return failure("Repository service unavailable.", 503);
  }
}
