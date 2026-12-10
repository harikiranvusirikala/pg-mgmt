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
  await page.getByRole("button", { name: "Add rooms" }).first().click();
  const add = page.getByRole("form", { name: "Add rooms" });
  await add.getByLabel("Floor").fill(floor);
  await add.getByLabel("Beds in each room").fill(String(beds));
  await add.getByLabel("Room numbers").fill(roomNos);
  if (rent) await add.getByLabel("Rent per bed (optional)").fill(rent);
  await add.getByRole("button", { name: "Add rooms" }).click();
  await expect(page.getByText(/^Added \d+ rooms?\.$/)).toBeVisible();
}
