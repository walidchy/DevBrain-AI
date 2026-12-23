import { createHash, randomBytes } from "node:crypto";

export interface Session {
  observer: string;
  expiresAt: number;
}

const lifetime = 8 * 60 * 60 * 1000;

const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");

/** Stores the digest of a token, so a copied table cannot sign anyone in. */
export class SessionStore {
  readonly #sessions = new Map<string, Session>();
  readonly #now: () => number;

  constructor(now: () => number = Date.now) {
    this.#now = now;
  }

  open(observer: string): string {
    const token = randomBytes(32).toString("base64url");
    this.#sessions.set(digest(token), {
      observer,
      expiresAt: this.#now() + lifetime,
    });
    return token;
  }

  authenticate(token: string | undefined): Session | null {
    if (!token) return null;
    const session = this.#sessions.get(digest(token));
    if (!session) return null;
    if (session.expiresAt <= this.#now()) {
      this.#sessions.delete(digest(token));
      return null;
    }
    return session;
  }

  close(token: string): void {
    this.#sessions.delete(digest(token));
  }
}

export function sessionCookie(token: string): string {
  return [
    "observer=" + token,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=" + lifetime / 1000,
  ].join("; ");
}

export function readCookie(header: string | undefined): string | undefined {
  return header
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("observer="))
    ?.slice("observer=".length);
}
