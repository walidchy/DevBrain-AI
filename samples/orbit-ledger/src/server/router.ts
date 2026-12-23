import type { IncomingMessage, ServerResponse } from "node:http";
import { readCookie, type Session, type SessionStore } from "./session.ts";

export type Handler = (
  request: IncomingMessage,
  response: ServerResponse,
  session: Session | null,
) => Promise<void> | void;

export interface Route {
  method: "GET" | "POST";
  path: string;
  open?: boolean;
  handle: Handler;
}

export function send(
  response: ServerResponse,
  status: number,
  body: unknown,
): void {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body));
}

/** Every route needs a session unless it is marked as open. */
export function createRouter(routes: Route[], sessions: SessionStore) {
  return async (request: IncomingMessage, response: ServerResponse) => {
    const { pathname } = new URL(request.url ?? "/", "http://ledger.local");
    const route = routes.find(
      (item) => item.path === pathname && item.method === request.method,
    );
    if (!route) return send(response, 404, { error: "Not found" });

    const session = sessions.authenticate(readCookie(request.headers.cookie));
    if (!route.open && !session)
      return send(response, 401, { error: "Sign in to read the ledger" });

    try {
      await route.handle(request, response, session);
    } catch {
      send(response, 500, { error: "The ledger could not answer" });
    }
  };
}
