import { expect, hasDatabase, test } from "./fixtures";
import { addDays, today } from "@/domain/dates";
import { addAndCheckIn, addRoomsViaUi, createPgViaUi } from "./helpers";

test.skip(!hasDatabase, "needs MONGODB_URI");

const count = (page: import("@playwright/test").Page, day: "Today" | "Tomorrow", meal: string) =>
  page.getByRole("heading", { name: new RegExp(`^${day}`) }).locator("xpath=ancestor::*[self::section or @data-slot='card'][1]").getByRole("listitem", { name: new RegExp(`^${meal}:`) });

test("meal counts, skips by the admin and the tenant, the Kitchen link and pausing meals", async ({ openPage, page, signIn }) => {
  await signIn(page, "Owner Meera");
  const pgUrl = await createPgViaUi(page, "Meera Mess");
  await addRoomsViaUi(page, pgUrl, "1", "101", 2);
  const tenantEmail = `uma.${Date.now()}@example.com`;
  await addAndCheckIn(page, pgUrl, "Uma Veg", "101 (0/2)", { email: tenantEmail, foodPlan: "Veg" });
  await addAndCheckIn(page, pgUrl, "Vikram Nonveg", "101 (1/2)", { foodPlan: "Non-Veg" });

  // The Meals page: both eat; the admin skips Vikram's lunch tomorrow.
  await page.goto(`${pgUrl}/meals`);
  await expect(count(page, "Tomorrow", "Lunch")).toHaveAccessibleName("Lunch: 2, 1 veg, 1 non-veg");
  await page.getByRole("tab", { name: "Tomorrow" }).click();
  // No full list: find the tenant first (owner request).
  await expect(page.getByText("Search for a tenant by name, room or phone, or see who is skipping.").filter({ visible: true })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search name, room or phone" }).fill("Vikram");
  await page.getByRole("button", { name: "Lunch for Vikram Nonveg: eating" }).click();
  await expect(page.getByRole("button", { name: "Lunch for Vikram Nonveg: skipped" })).toBeVisible();
  await expect(count(page, "Tomorrow", "Lunch")).toHaveAccessibleName("Lunch: 1, 1 veg, 0 non-veg");

  // Finding people: by name, room or phone, or everyone skipping (owner request).
  const tomorrowList = page.getByRole("list", { name: "Who eats tomorrow" });
  const search = page.getByRole("searchbox", { name: "Search name, room or phone" });
  await search.fill("vik");
  await expect(tomorrowList.getByRole("listitem")).toHaveCount(1);
  await expect(tomorrowList).toContainText("Vikram Nonveg");
  await expect(tomorrowList).toContainText("Room 101");
  await search.fill("101");
  await expect(tomorrowList.getByRole("listitem")).toHaveCount(2);
  await search.fill("zzz");
  await expect(page.getByText("Nobody matches. Try another name, room or phone.").filter({ visible: true })).toBeVisible();
  await search.fill("");
  await expect(tomorrowList).toBeHidden(); // back to just the search
  await page.getByRole("button", { name: "Skipping only" }).click();
  await expect(tomorrowList.getByRole("listitem")).toHaveCount(1);
  await expect(tomorrowList).toContainText("Vikram Nonveg");
  await page.getByRole("button", { name: "Skipping only" }).click();
  await expect(tomorrowList).toBeHidden();

  // The Kitchen link: counts, no names, no sign-in.
  await page.getByRole("button", { name: "Make a Kitchen link" }).click();
  const kitchenBox = page.getByRole("textbox", { name: "Kitchen link" });
  await expect(kitchenBox).toHaveValue(/\/k\//);
  const kitchenUrl = new URL(await kitchenBox.inputValue()).pathname;
  const cookPage = await openPage();
  await cookPage.goto(kitchenUrl);
  await expect(cookPage.getByRole("heading", { name: "Meera Mess: kitchen" })).toBeVisible();
  await expect(count(cookPage, "Tomorrow", "Lunch")).toHaveAccessibleName("Lunch: 1, 1 veg, 0 non-veg");
  await expect(cookPage.getByText("Uma Veg")).toHaveCount(0);
  await expect(cookPage.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

  // Uma skips tomorrow's dinner herself (always open), then pauses her meals.
  const tenantPage = await openPage();
  await signIn(tenantPage, "Uma Veg", { email: tenantEmail });
  await tenantPage.goto(`/me/${pgUrl.split("/").pop()}`);
  // Tomorrow in India, by date: today's dinner may already be closed, depending on when this runs.
  const tomorrow = addDays(today(), 1);
  await tenantPage.getByRole("button", { name: `Dinner on ${tomorrow}: eating` }).click();
  await expect(tenantPage.getByRole("button", { name: `Dinner on ${tomorrow}: skipped` })).toBeVisible();
  await cookPage.reload();
  await expect(count(cookPage, "Tomorrow", "Dinner")).toHaveAccessibleName("Dinner: 1, 0 veg, 1 non-veg");

  await tenantPage.getByRole("switch", { name: "Pause meals" }).click();
  await expect(tenantPage.getByText("Meals paused").first()).toBeVisible();
  await tenantPage.getByRole("switch", { name: "Pause meals" }).click();
  await expect(tenantPage.getByText("Meals back on.")).toBeVisible();

  // A new Kitchen link retires the old one.
  await page.getByRole("button", { name: "Make a new link" }).click();
  await expect(page.getByText(/New Kitchen link made/)).toBeVisible();
  await cookPage.reload();
  await expect(cookPage.getByText("This Kitchen link doesn't work")).toBeVisible();

  // Cut-off times can be changed in Settings.
  await page.goto(`${pgUrl}/settings`);
  const cutoffs = page.getByRole("form", { name: "Meal cut-offs" });
  await cutoffs.locator('input[name="dinner-time"]').fill("17:30");
  await cutoffs.getByRole("button", { name: "Save cut-offs" }).click();
  await expect(cutoffs.getByRole("status")).toHaveText("Saved.");
});
