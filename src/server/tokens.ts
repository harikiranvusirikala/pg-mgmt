import { randomBytes } from "node:crypto";

/** A link token (Join and Kitchen links, §7): 32 random bytes, unguessable. */
export function newLinkToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Whether a string could be a link token, checked before it reaches a query. */
export function isLinkToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}
