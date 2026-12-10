/**
 * Security headers for every response (ARCHITECTURE.md §11), applied by next.config.ts.
 * The CSP is fixed at build time and allows inline scripts: nonces would need every page drawn
 * per request, which Cache Components doesn't allow. A feature that loads anything from another
 * origin adds it here, with its unit test.
 */
export interface HeaderEnv {
  NODE_ENV?: string;
}

/** Google account photos (Better Auth's `user.image`, from step 3). */
const ACCOUNT_PHOTOS = "https://*.googleusercontent.com";

export function contentSecurityPolicy(env: HeaderEnv): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(env.NODE_ENV === "development" ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ACCOUNT_PHOTOS],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
}

export function securityHeaders(env: HeaderEnv): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(env) },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}

/** next.config.ts's headers(): the security headers on every address. */
export function headerRules(env: HeaderEnv): { source: string; headers: { key: string; value: string }[] }[] {
  return [{ source: "/(.*)", headers: securityHeaders(env) }];
}
