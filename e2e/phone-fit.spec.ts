import { expect, hasDatabase, test } from "./fixtures";
import { addAndCheckIn, addRoomsViaUi, createPgViaUi } from "./helpers";

test.skip(!hasDatabase, "needs MONGODB_URI");

/** Elements whose right edge is past the screen: the page would scroll sideways on a phone. */
async function overflowing(page: import("@playwright/test").Page): Promise<string[]> {
  return page.evaluate(() => {
    // The phone's screen, not the layout: a phone widens the layout to fit content that's too wide.
    const width = window.screen.width;
    const wide = (el: Element) => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().right > width + 1 && getComputedStyle(el).position !== "fixed";
    const found: string[] = [];
    // The innermost ones: the cause, not every container stretched around it.
    for (const el of document.querySelectorAll<HTMLElement>("body *")) {
      if (!wide(el) || [...el.children].some(wide)) continue;
      found.push(`${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 5).join(".")} "${(el.textContent ?? "").trim().slice(0, 30)}" right=${Math.round(el.getBoundingClientRect().right)}`);
    }
    return found.slice(0, 8);
  });
}

test("every page fits a phone's width (nothing scrolls sideways)", async ({ page, signIn }, testInfo) => {
  test.skip(testInfo.project.name !== "phone");
  test.setTimeout(120_000);
  await signIn(page, "Fit Owner");
  const pgUrl = await createPgViaUi(page, "Fit Check PG");
  await addRoomsViaUi(page, pgUrl, "1", "101", 2, "6500");
  await addAndCheckIn(page, pgUrl, "Asha Fit", "101 (0/2)", { foodPlan: "Veg" });
  // Long email addresses: a pending invite in Settings.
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
});
