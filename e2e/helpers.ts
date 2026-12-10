import { expect, type Page } from "@playwright/test";

/** Creates a PG through the dashboard (F2) and returns its path, `/pg/<id>`. */
export async function createPgViaUi(page: Page, name: string): Promise<string> {
  await page.goto("/dashboard?create=1");
  const form = page.getByRole("form", { name: "Create a PG" });
  await form.getByLabel("PG name").fill(name);
  await form.getByRole("button", { name: "Create PG" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Today" })).toBeVisible();
  return new URL(page.url()).pathname;
}

/** Adds rooms through the Rooms page (F4). */
export async function addRoomsViaUi(page: Page, pgUrl: string, floor: string, roomNos: string, beds: number, rent?: string): Promise<void> {
  await page.goto(`${pgUrl}/rooms`);
  await page.getByRole("button", { name: "Add a floor" }).first().click();
  const add = page.getByRole("form", { name: "Add a floor" });
  await add.getByLabel("Floor").fill(floor);
  await add.getByLabel("Beds in each room").fill(String(beds));
  await add.getByLabel("Room numbers").fill(roomNos);
  if (rent) await add.getByLabel("Rent per bed (optional)").fill(rent);
  await add.getByRole("button", { name: "Add rooms" }).click();
  await expect(page.getByText(/^Added \d+ rooms?\.$/)).toBeVisible();
}

/** Adds a tenant on the Tenants page and checks them in to `roomLabel` (e.g. "101 (0/2)"). Leaves the page on the tenant. */
export async function addAndCheckIn(page: Page, pgUrl: string, name: string, roomLabel: string, options: { email?: string; foodPlan?: "Veg" | "Non-Veg" | "No food" } = {}): Promise<void> {
  await page.goto(`${pgUrl}/tenants`);
  await page.getByRole("button", { name: "Add tenant" }).click();
  const add = page.getByRole("form", { name: "Add tenant" });
  await add.getByLabel("Name").fill(name);
  if (options.email) await add.getByLabel("Gmail (optional)").fill(options.email);
  if (options.foodPlan) await add.getByRole("radio", { name: options.foodPlan, exact: true }).click();
  await add.getByRole("button", { name: "Add tenant" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await page.getByRole("button", { name: "Check in" }).click();
  const checkIn = page.getByRole("form", { name: `Check in ${name}` });
  await checkIn.getByLabel("Room").selectOption({ label: roomLabel });
  await checkIn.getByLabel("Monthly rent (₹)").fill("5000");
  await checkIn.getByRole("button", { name: "Check in" }).click();
  await expect(page.getByText("Checked in.")).toBeVisible();
}

/** Elements whose right edge is past the screen: the page would scroll sideways on a phone. */
export async function overflowing(page: Page): Promise<string[]> {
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
