import { expect, hasDatabase, test } from "./fixtures";
import { addAndCheckIn, addRoomsViaUi, createPgViaUi } from "./helpers";

test.skip(!hasDatabase, "needs MONGODB_URI");

test("a tenant joins by link, is checked in, gives notice, moves room and checks out", async ({ openPage, page, signIn }) => {
  await signIn(page, "Owner Om");
  const pgUrl = await createPgViaUi(page, "Om Residency");
  await addRoomsViaUi(page, pgUrl, "5", "501", 1, "6500");
  await addRoomsViaUi(page, pgUrl, "5", "502", 2, "5500");

  // The Join link.
  await page.goto(`${pgUrl}/tenants`);
  await page.getByRole("button", { name: "Make a Join link" }).click();
  const linkBox = page.getByRole("textbox", { name: "Join link" });
  await expect(linkBox).toHaveValue(/\/join\//);
  await expect(page.getByRole("img", { name: "QR code for the Join link" })).toBeVisible();
  const joinUrl = new URL(await linkBox.inputValue()).pathname;

  // The tenant opens it signed out, signs in, and joins.
  const tenantPage = await openPage();
  await tenantPage.goto(joinUrl);
  const joinHeading = tenantPage.getByRole("heading", { level: 1, name: "Join Om Residency" });
  await expect(joinHeading).toBeVisible();
  await expect(tenantPage.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  // The heading, then the explanation below it at full width (they once sat side by side, squeezed).
  const [headingBox, textBox] = [await joinHeading.boundingBox(), await tenantPage.getByText(/^Tell the PG who you are/).boundingBox()];
  expect(textBox!.y).toBeGreaterThan(headingBox!.y + headingBox!.height - 1);
  expect(Math.abs(textBox!.x - headingBox!.x)).toBeLessThan(2);
  await tenantPage.screenshot({ path: `test-results/screens/${test.info().project.name}-join.png`, animations: "disabled" });
  const tenantEmail = `tara.${Date.now()}@example.com`;
  await signIn(tenantPage, "Tara Singh", { email: tenantEmail });
  await tenantPage.reload();
  const join = tenantPage.getByRole("form", { name: "Join" });
  await expect(join.getByLabel("Your name")).toHaveValue("Tara Singh");
  await join.getByLabel("Phone").fill("12345");
  await join.getByRole("button", { name: "Join" }).click();
  await expect(join.getByRole("alert")).toHaveText("Phone must be exactly 10 digits.");
  await join.getByLabel("Phone").fill("98480 12345");
  await join.getByRole("radio", { name: "Non-Veg" }).click();
  await join.getByRole("button", { name: "Join" }).click();
  await expect(tenantPage.getByText("Waiting for a room")).toBeVisible();
  await tenantPage.goto("/dashboard");
  await expect(tenantPage.getByRole("region", { name: "Where I stay" }).getByRole("link", { name: "Om Residency" })).toBeVisible();

  // The owner checks her in to 501 from the waiting list.
  await page.reload();
  await page.getByRole("tab", { name: /Waiting/ }).click();
  await page.getByRole("button", { name: "Check in Tara Singh" }).filter({ visible: true }).click();
  const checkIn = page.getByRole("form", { name: "Check in Tara Singh" });
  await checkIn.getByLabel("Room").selectOption({ label: "501 (0/1)" });
  await expect(checkIn.getByLabel("Monthly rent (₹)")).toHaveValue("6500"); // from the room's rent per bed
  await checkIn.getByLabel("Deposit (₹, optional)").fill("10000");
  await checkIn.getByRole("button", { name: "Check in" }).click();
  await expect(page.getByText("Checked in.")).toBeVisible();
  await page.getByRole("tab", { name: /Current/ }).click();
  await expect(page.getByRole("tabpanel").getByText("Tara Singh").filter({ visible: true })).toBeVisible();

  // She sees her room, and turns continuous stay off.
  await tenantPage.goto(`/me/${pgUrl.split("/").pop()}`);
  await expect(tenantPage.getByText("Room 501")).toBeVisible();
  await tenantPage.getByRole("switch", { name: "Continuous stay" }).click();
  await expect(tenantPage.getByText(/Planned leaving day/)).toBeVisible();
  await expect(tenantPage.getByLabel("Leaving on")).toBeVisible();

  // The owner sees the notice, moves her to 502, changes rent and checks her out.
  await page.reload();
  await expect(page.getByText(/Leaving/).filter({ visible: true }).first()).toBeVisible();
  await page.getByRole("link", { name: /Tara Singh/ }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Tara Singh" })).toBeVisible();
  await page.getByRole("button", { name: "Move room" }).click();
  const move = page.getByRole("form", { name: "Move room" });
  await move.getByLabel("New room").selectOption({ label: "502 (0/2)" });
  await move.getByRole("button", { name: "Move" }).click();
  await expect(page.getByText("Room changed.")).toBeVisible();
  await page.getByRole("button", { name: "Change rent" }).click();
  const rent = page.getByRole("form", { name: "Change rent" });
  await rent.getByLabel("New monthly rent (₹)").fill("6000");
  await rent.getByRole("button", { name: "Change rent" }).click();
  await expect(page.getByText("Rent changed.")).toBeVisible();
  await page.getByRole("button", { name: "Check out" }).click();
  const out = page.getByRole("form", { name: "Check out Tara Singh" });
  await out.getByRole("button", { name: "Check out" }).click();
  await expect(page.getByText("Checked out.")).toBeVisible();
});

test("add a tenant without a Gmail, check them in, and full rooms can't be chosen", async ({ page, signIn }) => {
  await signIn(page, "Owner Pia");
  const pgUrl = await createPgViaUi(page, "Pia House");
  await addRoomsViaUi(page, pgUrl, "1", "101", 1);
  await page.goto(`${pgUrl}/tenants`);
  for (const name of ["Kiran Rao", "Leela Das"]) {
    await page.goto(`${pgUrl}/tenants`);
    await page.getByRole("button", { name: "Add tenant" }).click();
    const add = page.getByRole("form", { name: "Add tenant" });
    await add.getByLabel("Name").fill(name);
    await add.getByRole("button", { name: "Add tenant" }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible(); // opens the new tenant
    await page.getByRole("button", { name: "Check in" }).click();
    const checkIn = page.getByRole("form", { name: `Check in ${name}` });
    const room = checkIn.getByLabel("Room");
    if (name === "Leela Das") {
      await expect(room.locator("option", { hasText: "101 (1/1), full" })).toBeDisabled();
      await page.getByRole("button", { name: "Cancel" }).click();
      break;
    }
    await room.selectOption({ label: "101 (0/1)" });
    await checkIn.getByLabel("Monthly rent (₹)").fill("5000");
    await checkIn.getByRole("button", { name: "Check in" }).click();
    await expect(page.getByText("Checked in.")).toBeVisible();
  }
  await page.goto(`${pgUrl}/rooms`);
  await expect(page.getByRole("button", { name: /^Room 101\s*,\s*Full\s*,\s*1\/1 beds filled/ })).toContainText("Kiran Rao");
});

test("a food-plan change shows when it starts, everywhere, and the form keeps it (owner report)", async ({ page, signIn }) => {
  await signIn(page, "Owner Food");
  const pgUrl = await createPgViaUi(page, "Food Court PG");
  await addRoomsViaUi(page, pgUrl, "1", "101", 2);
  await addAndCheckIn(page, pgUrl, "Karteek Rao", "101 (0/2)", { foodPlan: "Veg" });
  const tenantUrl = page.url();
  const details = page.getByRole("form", { name: "Tenant details" });
  await details.getByRole("radio", { name: "Non-Veg", exact: true }).click();
  await details.getByRole("button", { name: "Save details" }).click();
  // It starts at the next meal still open (with the default cut-offs, never today's breakfast): today starts Veg.
  await expect(details.getByRole("status")).toContainText(/Details saved\. Non-Veg from (today's (lunch|dinner)|tomorrow's (breakfast|lunch))\./);

  await page.goto(tenantUrl);
  await expect(page.getByRole("form", { name: "Tenant details" }).getByRole("radio", { name: "Non-Veg", exact: true })).toBeChecked();
  await expect(page.locator("main")).toContainText(/Veg\s*→?\s*, then\s*Non-Veg from (breakfast|lunch|dinner), \d{1,2} \w{3}/);
  await page.goto(`${pgUrl}/tenants`);
  await expect(page.getByRole("tabpanel").filter({ visible: true })).toContainText(/, then\s*Non-Veg from/);
});
