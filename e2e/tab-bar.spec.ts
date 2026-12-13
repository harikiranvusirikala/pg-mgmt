import { expect, hasDatabase, test } from "./fixtures";
import { createPgViaUi } from "./helpers";

test.skip(!hasDatabase, "needs MONGODB_URI");

test("each user's tab bar is their own, and stays after a reload", async ({ page, signIn, openPage }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "the tab bar is for phones");
  await signIn(page, "Tab Owner");
  const pgUrl = await createPgViaUi(page, "Tab Towers");
  const bar = page.getByRole("navigation", { name: "PG pages" }).filter({ visible: true });
  await expect(bar.getByRole("link")).toHaveText(["Today", "Tenants", "Rooms", "Money"]);

  await bar.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Arrange the tab bar" }).click();
  const sheet = page.getByRole("dialog", { name: "Arrange the tab bar" });
  await sheet.getByRole("button", { name: "Remove Tenants from the tab bar" }).click();
  await sheet.getByRole("button", { name: "Add Meals to the tab bar" }).click();
  await sheet.getByRole("button", { name: "Save tab bar" }).click();
  await expect(page.getByText("Tab bar saved.")).toBeVisible();
  await expect(bar.getByRole("link")).toHaveText(["Today", "Rooms", "Money", "Meals"]);

  await page.reload();
  await expect(bar.getByRole("link")).toHaveText(["Today", "Rooms", "Money", "Meals"]);
  await page.goto(`${pgUrl}/money`);
  await expect(bar.getByRole("link")).toHaveText(["Today", "Rooms", "Money", "Meals"]);

  // Someone else (an admin they invite) keeps the default.
  await page.goto(`${pgUrl}/settings`);
  const adminEmail = `tab.admin.${Date.now()}@example.com`;
  await page.getByRole("textbox", { name: "Invite an admin" }).fill(adminEmail);
  await page.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByRole("list", { name: "Invites waiting" })).toBeVisible();
  const admin = await openPage();
  await signIn(admin, "Tab Admin", { email: adminEmail });
  await admin.goto("/dashboard");
  await admin.getByRole("button", { name: "Accept the invite to Tab Towers" }).click();
  await expect(admin).toHaveURL(pgUrl);
  await expect(admin.getByRole("navigation", { name: "PG pages" }).filter({ visible: true }).getByRole("link")).toHaveText(["Today", "Tenants", "Rooms", "Money"]);
});
