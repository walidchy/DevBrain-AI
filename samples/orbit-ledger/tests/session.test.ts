import assert from "node:assert/strict";
import { test } from "node:test";
import {
  readCookie,
  sessionCookie,
  SessionStore,
} from "../src/server/session.ts";

test("a session ends after eight hours", () => {
  let now = 0;
  const sessions = new SessionStore(() => now);
  const token = sessions.open("noor");
  assert.equal(sessions.authenticate(token)?.observer, "noor");
  now = 8 * 60 * 60 * 1000;
  assert.equal(sessions.authenticate(token), null);
});

test("the cookie stays out of reach of scripts", () => {
  const cookie = sessionCookie("abc");
  assert.match(cookie, /HttpOnly; SameSite=Strict/);
  assert.equal(readCookie("theme=dark; " + cookie), "abc");
});
