import { expect, hasDatabase, test } from "./fixtures";
import { addAndCheckIn, addRoomsViaUi, createPgViaUi, overflowing } from "./helpers";

test.skip(!hasDatabase, "needs MONGODB_URI");

test("every page fits a phone's width (nothing scrolls sideways)", async ({ page, signIn, openPage }, testInfo) => {
  test.skip(testInfo.project.name !== "phone");
  test.setTimeout(120_000);
  await signIn(page, "Fit Owner");
  const pgUrl = await createPgViaUi(page, "Fit Check PG");
  await addRoomsViaUi(page, pgUrl, "1", "101", 2, "6500");
  // Long email addresses: a tenant's Gmail (on their page, the staff tenant page and the Join page)…
  const tenantEmail = `asha.fit.with.a.long.address.${Date.now()}@example.com`;
  await addAndCheckIn(page, pgUrl, "Asha Fit", "101 (0/2)", { email: tenantEmail, foodPlan: "Veg" });
  expect(await overflowing(page), "the tenant page is wider than the phone").toEqual([]);
  // …and a pending invite in Settings.
  await page.goto(`${pgUrl}/settings`);
  await page.getByRole("textbox", { name: "Invite an admin" }).fill("a.very.long.email.address.for.testing.widths@example.com");
  await page.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByRole("list", { name: "Invites waiting" })).toBeVisible();
  for (const path of ["", "/rooms", "/tenants", "/meals", "/money", "/reports", "/settings"]) {
    await page.goto(`${pgUrl}${path}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await overflowing(page), `${path || "/"} is wider than the phone`).toEqual([]);
  }
  await page.goto("/dashboard");
  expect(await overflowing(page), "/dashboard").toEqual([]);

  await page.goto(`${pgUrl}/tenants`);
  await page.getByRole("button", { name: "Make a Join link" }).click();
  const joinUrl = new URL(await page.getByRole("textbox", { name: "Join link" }).inputValue()).pathname;
  const tenant = await openPage();
  await signIn(tenant, "Asha Fit", { email: tenantEmail });
  await tenant.goto(`/me/${pgUrl.split("/").pop()}`);
  await expect(tenant.getByRole("heading", { level: 1, name: "Asha Fit" })).toBeVisible();
  expect(await overflowing(tenant), "/me is wider than the phone").toEqual([]);
  const newcomer = await openPage();
  await signIn(newcomer, "New Comer", { email: `new.comer.with.a.long.address.${Date.now()}@example.com` });
  await newcomer.goto(joinUrl);
  await expect(newcomer.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await overflowing(newcomer), "/join is wider than the phone").toEqual([]);
});
