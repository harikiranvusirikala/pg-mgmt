import { expect, hasDatabase, test } from "./fixtures";
import { addAndCheckIn, addRoomsViaUi, createPgViaUi } from "./helpers";

test.skip(!hasDatabase, "needs MONGODB_URI");

test("Today sums up beds, dues and payments; Reports draws the charts", async ({ page, signIn }, testInfo) => {
  test.setTimeout(120_000);
  await signIn(page, "Owner Tanvi");
  const pgUrl = await createPgViaUi(page, "Tanvi Towers");
  await addRoomsViaUi(page, pgUrl, "2", "201", 2);
  await addAndCheckIn(page, pgUrl, "Ishaan Roy", "201 (0/2)", { foodPlan: "Veg" }); // rent ₹5,000, due today

  // Pay part of it, from the tenant's page.
  await page.getByRole("button", { name: "Record payment" }).click();
  const pay = page.getByRole("form", { name: "Record a payment" });
  await pay.getByLabel("Amount (₹)").fill("2000");
  await pay.getByRole("button", { name: "Save payment" }).click();
  await expect(page.getByRole("heading", { name: "Receipt TT-0001" })).toBeVisible();

  await page.goto(pgUrl);
  await expect(page.getByText("1 / 2")).toBeVisible();
  await expect(page.getByText("1 vacant")).toBeVisible();
  const dues = page.getByRole("heading", { name: "Dues", exact: true }).locator("xpath=ancestor::*[@data-slot='card'][1]");
  await expect(dues).toContainText("Ishaan Roy");
  await expect(dues).toContainText("₹3,000");
  await expect(page.getByRole("heading", { name: "Recent payments" }).locator("xpath=ancestor::*[@data-slot='card'][1]")).toContainText("TT-0001");
  await expect(page.getByRole("link", { name: /Add your rooms/ }).getByLabel("Done")).toBeVisible();
  await page.screenshot({ path: `test-results/screens/${testInfo.project.name}-real-today.png`, fullPage: true, animations: "disabled" });

  // Reports: three charts, 30 or 90 days, a table view.
  await page.goto(`${pgUrl}/reports`);
  await expect(page.getByRole("img", { name: /^Beds filled,/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /^Meals,/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /^Collections,/ })).toBeVisible();
  await expect(page.getByRole("list", { name: "Meals: legend" })).toContainText("Breakfast");
  await expect(page.getByRole("list", { name: "Veg and Non-Veg: legend" })).toContainText("Non-Veg");
  await page.screenshot({ path: `test-results/screens/${testInfo.project.name}-real-reports.png`, fullPage: true, animations: "disabled" });
  if (testInfo.project.name === "desktop") {
    const chart = page.getByRole("img", { name: /^Beds filled,/ });
    const box = (await chart.boundingBox())!;
    await page.mouse.move(box.x + box.width - 80, box.y + box.height / 2);
    await expect(page.getByRole("status").filter({ hasText: "Filled" })).toBeVisible();
  }
  await page.getByText("Show as a table").first().click();
  await expect(page.getByRole("table", { name: "Beds filled" })).toBeVisible();
  await page.getByRole("link", { name: "90 days" }).click();
  await expect(page).toHaveURL(`${pgUrl}/reports/90`);
  await expect(page.getByText("The last 90 days")).toBeVisible();
});
