export const dynamic = "force-dynamic";

async function probe(group: "liveness" | "readiness") {
  try {
    const response = await fetch(
      `http://127.0.0.1:8180/actuator/health/${group}`,
      {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(4000),
      },
    );
    return response.ok && (await response.json()).status === "UP";
  } catch {
    return false;
  }
}

export async function GET() {
  const [live, ready] = await Promise.all([
    probe("liveness"),
    probe("readiness"),
  ]);
  return Response.json(
    { live, ready, checkedAt: new Date().toISOString() },
    {
      status: live && ready ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
