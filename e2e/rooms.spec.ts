import { expect, hasDatabase, test } from "./fixtures";
import { createPgViaUi } from "./helpers";

test.skip(!hasDatabase, "needs MONGODB_URI");

test("add rooms floor by floor, view one floor, edit a room and remove one", async ({ page, signIn }) => {
  await signIn(page, "Rooms Owner");
  const pgUrl = await createPgViaUi(page, "Floor Five PG");
  await page.goto(`${pgUrl}/rooms`);
  await expect(page.getByText("No rooms yet")).toBeVisible();

  // Add floor 5 (501–504) with the range helper; a bad number is refused first.
  await page.getByRole("button", { name: "Add a floor" }).first().click();
  const add = page.getByRole("form", { name: "Add a floor" });
  await expect(add.getByLabel("Floor")).toHaveValue("1"); // the first floor is suggested…
  await expect(add.getByLabel("From")).toHaveValue("101"); // …with its first room
  await add.getByLabel("Floor").fill("5");
  await expect(add.getByLabel("From")).toHaveValue("501"); // the range follows the floor
  await add.getByLabel("Beds in each room").fill("4");
  await add.getByLabel("Room numbers").fill("501, 5#2");
  await add.getByRole("button", { name: "Add rooms" }).click();
  await expect(add.getByRole("alert")).toHaveText("Invalid room number: 5#2. Use letters, digits and hyphens.");
  await expect(add.getByLabel("Floor")).toHaveValue("5"); // nothing typed is lost after an error
  await add.getByLabel("Room numbers").fill("");
  await add.getByLabel("To").fill("504");
  await add.getByRole("button", { name: "Fill in" }).click();
  await expect(add.getByLabel("Room numbers")).toHaveValue("501, 502, 503, 504");
  await add.getByLabel("Rent per bed (optional)").fill("6500");
  await add.getByRole("button", { name: "Add rooms" }).click();
  await expect(page.getByText("Added 4 rooms.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Room 50[1-4]\s*,\s*4 free\s*,\s*0\/4 beds filled/ })).toHaveCount(4);

  await expect(page.getByRole("region", { name: "Floor 5" })).toContainText("4 rooms · 0 of 16 beds filled · 16 free");

  // More rooms on floor 5 from its own panel: the floor is fixed and the range starts after 504.
  await page.getByRole("button", { name: "Add rooms to floor 5" }).click();
  const more = page.getByRole("form", { name: "Add rooms to floor 5" });
  await expect(more.getByLabel("Floor")).toHaveCount(0);
  await expect(more.getByLabel("From")).toHaveValue("505");
  await more.getByLabel("Room numbers").fill("505");
  await more.getByRole("button", { name: "Add rooms" }).click();
  await expect(page.getByText("Added 1 room.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Floor 5" })).toContainText("5 rooms");

  // A second floor, and a duplicate refused.
  await page.getByRole("button", { name: "Add a floor" }).first().click();
  await expect(add.getByLabel("Floor")).toHaveValue("6");
  await add.getByLabel("Floor").fill("G");
  await add.getByLabel("Room numbers").fill("G-1, 501");
  await add.getByRole("button", { name: "Add rooms" }).click();
  await expect(add.getByRole("alert")).toHaveText("Already added: 501.");
  await add.getByLabel("Room numbers").fill("G-1");
  await add.getByRole("button", { name: "Add rooms" }).click();
  await expect(page.getByText("Added 1 room.")).toBeVisible();

  // One floor at a time.
  const floors = page.getByRole("group", { name: "Show floor" });
  await floors.getByRole("button", { name: /^Floor G/ }).click();
  await expect(floors.getByRole("button", { name: /^Floor G/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "Floor 5" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Room G-1\s*,\s*2 free\s*,\s*0\/2 beds filled/ })).toBeVisible();
  await floors.getByRole("button", { name: /^All floors/ }).click();
  await expect(page.getByRole("heading", { name: "Floor 5" })).toBeVisible();
  // Ground floor first, in the buttons and the panels.
  await expect(floors.getByRole("button")).toHaveText([/^All floors/, /^Floor G/, /^Floor 5/]);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Floor G", "Floor 5"]);
  await page.screenshot({ path: `test-results/screens/${test.info().project.name}-rooms.png`, fullPage: true, animations: "disabled" });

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
