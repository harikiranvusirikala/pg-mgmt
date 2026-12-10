import { expect, hasDatabase, test } from "./fixtures";
import { createPgViaUi } from "./helpers";

test.skip(!hasDatabase, "needs MONGODB_URI");

test("add rooms with a range, edit one, filter by floor and remove one", async ({ page, signIn }) => {
  await signIn(page, "Rooms Owner");
  const pgUrl = await createPgViaUi(page, "Floor Five PG");
  await page.goto(`${pgUrl}/rooms`);
  await expect(page.getByText("No rooms yet")).toBeVisible();

  // Add 501–504 with the range helper; a bad number is refused first.
  await page.getByRole("button", { name: "Add rooms" }).first().click();
  const add = page.getByRole("form", { name: "Add rooms" });
  await add.getByLabel("Floor").fill("5");
  await add.getByLabel("Beds in each room").fill("4");
  await add.getByLabel("Room numbers").fill("501, 5#2");
  await add.getByRole("button", { name: "Add rooms" }).click();
  await expect(add.getByRole("alert")).toHaveText("Invalid room number: 5#2. Use letters, digits and hyphens.");
  await expect(add.getByLabel("Floor")).toHaveValue("5"); // nothing typed is lost after an error
  await add.getByLabel("Room numbers").fill("");
  await add.getByLabel("From").fill("501");
  await add.getByLabel("To").fill("504");
  await add.getByRole("button", { name: "Fill in" }).click();
  await expect(add.getByLabel("Room numbers")).toHaveValue("501, 502, 503, 504");
  await add.getByLabel("Rent per bed (optional)").fill("6500");
  await add.getByRole("button", { name: "Add rooms" }).click();
  await expect(page.getByText("Added 4 rooms.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Room 50[1-4]\s*,\s*4 free\s*,\s*0\/4 beds filled/ })).toHaveCount(4);

  // A second floor, and a duplicate refused.
  await page.getByRole("button", { name: "Add rooms" }).first().click();
  await add.getByLabel("Floor").fill("G");
  await add.getByLabel("Room numbers").fill("G-1, 501");
  await add.getByRole("button", { name: "Add rooms" }).click();
  await expect(add.getByRole("alert")).toHaveText("Already added: 501.");
  await add.getByLabel("Room numbers").fill("G-1");
  await add.getByRole("button", { name: "Add rooms" }).click();
  await expect(page.getByText("Added 1 room.")).toBeVisible();

  await page.getByLabel("Filter by floor").selectOption({ label: "Floor G" });
  await expect(page.getByRole("heading", { name: "Floor 5" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Room G-1\s*,\s*2 free\s*,\s*0\/2 beds filled/ })).toBeVisible();
  await page.getByLabel("Filter by floor").selectOption({ label: "All floors" });

  // Edit 502: fewer beds and a comment.
  await page.getByRole("button", { name: /^Room 502\s*,\s*4 free\s*,\s*0\/4 beds filled/ }).click();
  const edit = page.getByRole("form", { name: "Room 502" });
  await edit.getByLabel("Beds").fill("3");
  await edit.getByLabel("Comments").fill("Attached bathroom");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Room saved.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Room 502\s*,\s*3 free\s*,\s*0\/3 beds filled/ })).toContainText("Attached bathroom");

  // Remove 504 (never used: deleted).
  await page.getByRole("button", { name: /^Room 504\s*,\s*4 free\s*,\s*0\/4 beds filled/ }).click();
  await page.getByRole("form", { name: "Room 504" }).getByRole("button", { name: "Remove room" }).click();
  await expect(page.getByText("Room removed.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Room 504/ })).toHaveCount(0);

  // Today's checklist ticks off "Add your rooms".
  await page.goto(pgUrl);
  await expect(page.getByRole("link", { name: /Add your rooms/ }).getByLabel("Done")).toBeVisible();
});
