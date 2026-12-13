import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, hasDatabase, test } from "./fixtures";
import { addAndCheckIn, addRoomsViaUi, createPgViaUi } from "./helpers";

// The accessibility pass (step 11): axe's WCAG 2.1 A and AA rules on every page, with real data, in
// Day and Night. All problems are collected and reported together, so one run shows them all.

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function audit(page: Page, label: string): Promise<string[]> {
  const found: string[] = [];
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    // The theme follows the device until chosen, so the page repaints in the new scheme.
    await expect(page.locator("html")).toHaveClass(scheme === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/);
    // Colours fade between themes: measure once every transition has finished.
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    for (const v of violations) {
      const where = v.nodes
        .slice(0, 3)
        .map((n) => `${n.target.join(" ")}${n.failureSummary ? ` [${n.failureSummary.split("\n").slice(1, 2).join("").trim()}]` : ""}`)
        .join("; ");
      found.push(`${label} (${scheme}): ${v.id}, ${v.help} → ${where}`);
    }
  }
  return found;
}

test("public pages meet WCAG 2.1 AA", async ({ page }) => {
  const problems: string[] = [];
  for (const path of ["/", "/dev/ui", "/dev/app", "/dev/app/tenants", "/dev/upi", `/k/${"x".repeat(43)}`]) {
    await page.goto(path);
    problems.push(...(await audit(page, path)));
  }
  expect(problems).toEqual([]);
});

test("signed-in pages meet WCAG 2.1 AA", async ({ page, signIn, openPage }) => {
  test.skip(!hasDatabase, "needs MONGODB_URI");
  test.setTimeout(180_000);
  await signIn(page, "Access Owner");
  const pgUrl = await createPgViaUi(page, "Access Residency");
  await addRoomsViaUi(page, pgUrl, "5", "501, 502", 2, "6500");
  await addRoomsViaUi(page, pgUrl, "G", "G-1", 3); // two floors: the floor buttons are checked too
  const tenantEmail = `asha.${Date.now()}@example.com`;
  await addAndCheckIn(page, pgUrl, "Asha Access", "501 (0/2)", { email: tenantEmail, foodPlan: "Veg" });
  const tenantUrl = new URL(page.url()).pathname;

  // A payment, for the receipt.
  await page.goto(`${pgUrl}/money`);
  await page.getByRole("button", { name: "Record a payment from Asha Access" }).click();
  await page.getByRole("form", { name: "Record a payment" }).getByRole("button", { name: "Save payment" }).click();
  await expect(page.getByRole("heading", { name: /^Receipt / })).toBeVisible();
  const receiptUrl = new URL(page.url()).pathname;

  // The Join and Kitchen links.
  await page.goto(`${pgUrl}/tenants`);
  await page.getByRole("button", { name: "Make a Join link" }).click();
  const joinUrl = new URL(await page.getByRole("textbox", { name: "Join link" }).inputValue()).pathname;
  await page.goto(`${pgUrl}/meals`);
  await page.getByRole("button", { name: "Make a Kitchen link" }).click();
  const kitchenUrl = new URL(await page.getByRole("textbox", { name: "Kitchen link" }).inputValue()).pathname;

  const problems: string[] = [];
  for (const path of ["/dashboard", pgUrl, `${pgUrl}/rooms`, `${pgUrl}/tenants`, tenantUrl, `${pgUrl}/meals`, `${pgUrl}/money`, `${pgUrl}/reports`, `${pgUrl}/settings`, receiptUrl, kitchenUrl]) {
    await page.goto(path);
    problems.push(...(await audit(page, path.replace(pgUrl, "/pg/<pg>"))));
  }

  // The tenant's own page, and the Join page for someone new.
  const tenant = await openPage();
  await signIn(tenant, "Asha Access", { email: tenantEmail });
  await tenant.goto(`/me/${pgUrl.split("/").pop()}`);
  problems.push(...(await audit(tenant, "/me/<pg>")));
  const newcomer = await openPage();
  await signIn(newcomer, "New Comer");
  await newcomer.goto(joinUrl);
  problems.push(...(await audit(newcomer, "/join/<token>")));

  expect(problems).toEqual([]);
});
