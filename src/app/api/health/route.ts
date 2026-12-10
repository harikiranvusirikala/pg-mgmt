import { connection } from "next/server";

/**
 * Liveness for the smoke test and uptime checks. `connection()` makes it run per request
 * (Cache Components would otherwise prerender it at build time and prove nothing).
 */
export async function GET() {
  await connection();
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
