import { expect, hasDatabase, test } from "./fixtures";

test("a signed-out visit to a private page goes to sign-in, keeping the link", async ({ request }) => {
  const response = await request.get("/dashboard?tab=x", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers()["location"]).toBe("/?returnTo=%2Fdashboard%3Ftab%3Dx");
});

test("a failed sign-in comes back with a plain message", async ({ page }) => {
  await page.goto("/?error=access_denied");
  await expect(page.getByRole("alert").filter({ hasText: "Sign-in was cancelled." })).toBeVisible();
});

test.describe("with the database", () => {
  // Better Auth's route connects to the database before anything else.
  test.skip(!hasDatabase, "needs MONGODB_URI");

  test("Sign in with Google sends the link along and goes to Google", async ({ page }) => {
    await page.goto("/?returnTo=%2Fdashboard%3Ftab%3Dx");
    const posted = page.waitForRequest((r) => r.url().includes("/api/auth/sign-in/social"));
    // Stop at Google: the test never contacts it.
    await page.route("https://accounts.google.com/**", (route) => route.fulfill({ status: 200, body: "Google" }));
    await page.getByRole("button", { name: "Sign in with Google" }).click();
    const body = (await posted).postDataJSON() as { callbackURL: string; provider: string };
    expect(body).toMatchObject({ provider: "google", callbackURL: "/dashboard?tab=x" });
    await page.waitForURL(/accounts\.google\.com/);
    expect(new URL(page.url()).searchParams.get("redirect_uri")).toBe("http://localhost:3100/api/auth/callback/google");
  });

  test("a returnTo to another site is ignored", async ({ page }) => {
    await page.goto("/?returnTo=https%3A%2F%2Fevil.example");
    const posted = page.waitForRequest((r) => r.url().includes("/api/auth/sign-in/social"));
    await page.route("https://accounts.google.com/**", (route) => route.fulfill({ status: 200, body: "Google" }));
    await page.getByRole("button", { name: "Sign in with Google" }).click();
    expect(((await posted).postDataJSON() as { callbackURL: string }).callbackURL).toBe("/dashboard");
  });

  test("the dashboard greets the user, and Sign out ends the session", async ({ page, signIn }) => {
    await signIn(page, "Asha Rao");
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1, name: "Welcome, Asha" })).toBeVisible();
    await page.getByRole("button", { name: "Asha Rao" }).click();
    await page.getByRole("menu", { name: "Account" }).getByRole("menuitem", { name: "Sign out" }).click();
    await page.waitForURL("/");
    const again = await page.request.get("/dashboard", { maxRedirects: 0 });
    expect(again.status()).toBe(307);
  });

  test("a garbage session cookie ends on the landing page once, without a loop", async ({ page, context }) => {
    await context.addCookies([{ name: "better-auth.session_token", value: "garbage", url: "http://localhost:3100" }]);
    // The page's dynamic part redirects while it streams, so wait for the response only, then for "/".
    await page.goto("/dashboard", { waitUntil: "commit" });
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  });
});
