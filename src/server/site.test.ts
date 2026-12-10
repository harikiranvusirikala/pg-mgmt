// @vitest-environment node
import { describe, expect, it } from "vitest";
import { robotsFor, siteUrl, sitemapFor } from "./site";

const production = { VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "pg-manage-easy.vercel.app" };
const preview = { VERCEL_ENV: "preview", VERCEL_URL: "pg-abc.vercel.app", VERCEL_BRANCH_URL: "pg-git-x.vercel.app", VERCEL_PROJECT_PRODUCTION_URL: "pg-manage-easy.vercel.app" };

describe("site", () => {
  it("knows its address, falling back to localhost", () => {
    expect(siteUrl(production)).toBe("https://pg-manage-easy.vercel.app");
    expect(siteUrl({ ...production, BETTER_AUTH_URL: "https://pg-manage-easy.vercel.app/" })).toBe("https://pg-manage-easy.vercel.app");
    expect(siteUrl(preview)).toBe("https://pg-git-x.vercel.app");
    expect(siteUrl({})).toBe("http://localhost:3000");
  });

  it("lets search engines read only the live site's landing page", () => {
    expect(robotsFor(production)).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/dashboard", "/pg/", "/me/", "/receipts/", "/join/", "/k/", "/dev/"] },
      sitemap: "https://pg-manage-easy.vercel.app/sitemap.xml",
    });
    for (const env of [preview, {}, { BETTER_AUTH_URL: "http://localhost:3000" }]) {
      expect(robotsFor(env)).toEqual({ rules: { userAgent: "*", disallow: "/" } });
    }
  });

  it("lists the landing page in the sitemap", () => {
    expect(sitemapFor(production)).toEqual([{ url: "https://pg-manage-easy.vercel.app/" }]);
  });
});
