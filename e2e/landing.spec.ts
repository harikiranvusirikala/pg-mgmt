import { expect, test } from "./fixtures";
import { overflowing } from "./helpers";

test("the landing page tells search engines and link previews what it is", async ({ page }) => {
  await page.goto("/");
  const meta = (selector: string) => page.locator(selector).first().getAttribute("content");
  expect((await meta('meta[name="description"]'))!.length).toBeLessThanOrEqual(160);
  expect(await meta('meta[property="og:title"]')).toBe("PG Manager: rooms, rent and meals for your PG");
  const imageUrl = (await meta('meta[property="og:image"]'))!;
  expect(imageUrl).toMatch(/\/opengraph-image\.png/);
  expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");
  expect(await meta('meta[name="google-site-verification"]')).toBe("iS4OF4-2DT8drLIM-FZU8JA8b-ALGsTFZEbWyQEoj8Y");
  expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toMatch(/^https?:\/\/[^/]+\/?$/); // the site's root, also with ?returnTo=
  const jsonLd = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(jsonLd).toMatchObject({ "@type": "WebApplication", name: "PG Manager" });

  // The image itself is served, as a PNG small enough for WhatsApp.
  const image = await page.request.get(new URL(imageUrl, page.url()).pathname + new URL(imageUrl, page.url()).search);
  expect(image.headers()["content-type"]).toBe("image/png");
  expect((await image.body()).length).toBeLessThan(300_000);
});

test("outside production, robots.txt keeps search engines away; the sitemap lists the landing page", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /");
  expect(robots).not.toContain("Allow:");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("<loc>");
});

test("no Google Tag Manager without GTM_ID, and no Tag Manager sources in the policy", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  const response = await page.goto("/?returnTo=%2Fdashboard");
  expect(response!.headers()["content-security-policy"]).not.toContain("googletagmanager");
  expect(await page.content()).not.toContain("googletagmanager");
  expect(requests.filter((url) => !url.startsWith(new URL(page.url()).origin))).toEqual([]);
});

test("the questions open, and the page fits a phone", async ({ page }, testInfo) => {
  await page.goto("/");
  const question = page.getByText("What does the cook see?");
  await question.click();
  await expect(page.getByText(/A Kitchen link that opens without signing in/)).toBeVisible();
  // The pictures of the app are hidden from screen readers; their captions describe them.
  await expect(page.getByRole("figure").first()).toBeVisible();
  if (testInfo.project.name === "phone") expect(await overflowing(page), "/ is wider than the phone").toEqual([]);
});

for (const scheme of ["light", "dark"] as const) {
  test(`screenshot: landing (${scheme})`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "PG Manager" })).toBeVisible();
    await page.screenshot({ path: `test-results/screens/${testInfo.project.name}-landing-${scheme}.png`, fullPage: true, animations: "disabled" });
  });
}
