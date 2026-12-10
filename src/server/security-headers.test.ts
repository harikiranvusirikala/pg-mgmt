import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, headerRules, securityHeaders } from "./security-headers";

const header = (env: { NODE_ENV?: string }, key: string) => securityHeaders(env).find((h) => h.key === key)?.value;

describe("security headers", () => {
  it("sends every header", () => {
    const keys = securityHeaders({ NODE_ENV: "production" }).map((h) => h.key);
    expect(keys).toEqual([
      "Content-Security-Policy",
      "Strict-Transport-Security",
      "X-Content-Type-Options",
      "X-Frame-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "Cross-Origin-Opener-Policy",
    ]);
    expect(header({}, "X-Frame-Options")).toBe("DENY");
    expect(header({}, "Permissions-Policy")).toContain("camera=()");
  });

  it("allows eval only in development", () => {
    expect(contentSecurityPolicy({ NODE_ENV: "production" })).not.toContain("unsafe-eval");
    expect(contentSecurityPolicy({ NODE_ENV: "test" })).not.toContain("unsafe-eval");
    expect(contentSecurityPolicy({ NODE_ENV: "development" })).toContain("'unsafe-eval'");
  });

  it("can't be framed and loads nothing from other origins except Google photos", () => {
    const csp = contentSecurityPolicy({ NODE_ENV: "production" });
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("connect-src 'self';");
    expect(csp.match(/https:\/\/[^\s;]+/g)).toEqual(["https://*.googleusercontent.com"]);
  });

  it("applies to every path", () => {
    expect(headerRules({}).map((r) => r.source)).toEqual(["/(.*)"]);
  });
});
