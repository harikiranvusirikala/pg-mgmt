import { mkdirSync } from "node:fs";
import type { Page } from "@playwright/test";
import sharp from "sharp";
import { today } from "@/domain/dates";
import { emailKey } from "@/server/email";
import { SEED_PG_NAME, seedDemoPg } from "@test/seed";
import { ObjectId } from "mongodb";
import { expect, hasDatabase, test } from "./fixtures";

// The README's pictures (docs/screenshots/), taken from the demo PG (test/seed.ts: invented people).
// Not part of the suite: run with `npm run screenshots`, or `screenshots` in .e2e-focus.

const OUT = "docs/screenshots";
const PG_NAME = "Sri Sai Residency";
const wanted = process.env.E2E_SCREENSHOTS === "1" || process.env.E2E_FOCUS === "1";

/** Paints `page` in the scheme and waits for the theme's colour fade to finish. */
async function scheme(page: Page, colorScheme: "light" | "dark") {
  await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveClass(colorScheme === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/);
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
}

/** Opens `path`, waits for it to settle, and saves the visible screen as `name`.png. */
async function shoot(page: Page, path: string, name: string, colorScheme: "light" | "dark" = "light", width?: number) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await scheme(page, colorScheme);
  const shot = await page.screenshot({ animations: "disabled", caret: "hide" });
  const image = width ? sharp(shot).resize({ width }) : sharp(shot);
  await image.png({ compressionLevel: 9, palette: true, quality: 95, effort: 10 }).toFile(`${OUT}/${name}.png`);
}

test("README screenshots", async ({ page, signIn, openPage, database }, testInfo) => {
  test.skip(!wanted, "only on request: npm run screenshots");
  test.skip(!hasDatabase, "needs MONGODB_URI");
  test.setTimeout(300_000);
  mkdirSync(OUT, { recursive: true });

  // The demo PG, owned by a fresh user, with the Join and Kitchen links made (so Today has no set-up card).
  const owner = await signIn(page, "Ramesh Gupta");
  const pgId = await seedDemoPg(database, owner.id, today());
  const pgs = database.db.collection("pgs");
  await pgs.updateOne({ _id: new ObjectId(pgId), name: SEED_PG_NAME }, { $set: { name: PG_NAME } });
  const base = `/pg/${pgId}`;
  await page.goto(`${base}/tenants`);
  await page.getByRole("button", { name: "Make a Join link" }).click();
  await expect(page.getByRole("textbox", { name: "Join link" })).toBeVisible();
  await page.goto(`${base}/meals`);
  await page.getByRole("button", { name: "Make a Kitchen link" }).click();
  const kitchenUrl = new URL(await page.getByRole("textbox", { name: "Kitchen link" }).inputValue()).pathname;

  if (testInfo.project.name === "desktop") {
    await page.setViewportSize({ width: 1280, height: 800 });
    await shoot(page, base, "desktop-today");
    await shoot(page, base, "desktop-today-dark", "dark");
    await shoot(page, `${base}/reports/90`, "desktop-reports");
    return;
  }

  // Phone shots: an iPhone 13's whole screen (390 × 844), saved at 1.5× (585 px wide).
  await page.setViewportSize({ width: 390, height: 844 });
  const phone = (path: string, name: string, colorScheme?: "light" | "dark") => shoot(page, path, `phone-${name}`, colorScheme, 585);
  await phone(base, "today");
  await phone(`${base}/rooms`, "rooms");
  await phone(`${base}/tenants`, "tenants");
  await phone(`${base}/money`, "money");
  await phone(`${base}/meals`, "meals");
  await phone(base, "today-dark", "dark");
  // "Who eats" on Meals, further down the page, for checking; not in the README.
  await page.goto(`${base}/meals`);
  await page.waitForLoadState("networkidle");
  await scheme(page, "light");
  await page.getByRole("heading", { name: "Who eats" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: "test-results/screens/phone-who-eats.png", animations: "disabled", caret: "hide" });

  // The cook's link, signed out.
  const cook = await openPage();
  await cook.setViewportSize({ width: 390, height: 844 });
  await shoot(cook, kitchenUrl, "phone-kitchen", "light", 585);

  // A tenant's own page.
  const email = `sai.teja.${owner.id.slice(-6)}@example.com`;
  await database.db.collection("tenants").updateOne({ pgId: new ObjectId(pgId), name: "Sai Teja Reddy" }, { $set: { email, emailKey: emailKey(email) } });
  const tenant = await openPage();
  await tenant.setViewportSize({ width: 390, height: 844 });
  await signIn(tenant, "Sai Teja Reddy", { email });
  await shoot(tenant, `/me/${pgId}`, "phone-tenant", "light", 585);

  // The same page on Android (one "Pay with a UPI app" button), for checking; not in the README.
  const android = await openPage({ userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" });
  await android.setViewportSize({ width: 390, height: 844 });
  await android.context().addCookies(await tenant.context().cookies());
  await android.goto(`/me/${pgId}`);
  await android.waitForLoadState("networkidle");
  await scheme(android, "light");
  await android.screenshot({ path: "test-results/screens/phone-tenant-android.png", animations: "disabled", caret: "hide" });
});
