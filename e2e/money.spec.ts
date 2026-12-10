import { expect, hasDatabase, test } from "./fixtures";
import { addAndCheckIn, addRoomsViaUi, createPgViaUi } from "./helpers";

test.skip(!hasDatabase, "needs MONGODB_URI");

test("dues, payments with receipts, charges, voids, the tenant's UPI payment and rent rules", async ({ page, signIn, openPage }) => {
  test.setTimeout(120_000);
  await signIn(page, "Owner Mohan");
  const pgUrl = await createPgViaUi(page, "Mohan Mansion");
  const pgId = pgUrl.split("/").pop()!;
  await page.goto(`${pgUrl}/settings`);
  const general = page.getByRole("form", { name: "General" });
  await general.getByLabel("UPI ID").fill("mohan@okhdfcbank");
  await general.getByRole("button", { name: "Save" }).click();
  await expect(general.getByRole("status")).toHaveText("Saved.");

  await addRoomsViaUi(page, pgUrl, "1", "101", 2);
  const tenantEmail = `neha.${Date.now()}@example.com`;
  await page.goto(`${pgUrl}/tenants`);
  await page.getByRole("button", { name: "Add tenant" }).click();
  const add = page.getByRole("form", { name: "Add tenant" });
  await add.getByLabel("Name").fill("Neha Gupta");
  await add.getByLabel("Phone").fill("9876543210");
  await add.getByLabel("Gmail (optional)").fill(tenantEmail);
  await add.getByRole("button", { name: "Add tenant" }).click();
  await page.getByRole("button", { name: "Check in" }).click();
  const checkIn = page.getByRole("form", { name: "Check in Neha Gupta" });
  await checkIn.getByLabel("Room").selectOption({ label: "101 (0/2)" });
  await checkIn.getByLabel("Monthly rent (₹)").fill("6000");
  await checkIn.getByLabel("Deposit (₹)").fill("10000");
  await checkIn.getByRole("button", { name: "Check in" }).click();
  await expect(page.getByText("Checked in.")).toBeVisible();

  // Dues: the deposit and the first month's rent, due today.
  await page.goto(`${pgUrl}/money`);
  const dues = page.getByRole("list", { name: "Dues" });
  await expect(dues).toContainText("Neha Gupta");
  await expect(dues).toContainText("₹16,000");
  await expect(page.getByRole("link", { name: /Remind Neha Gupta on WhatsApp/ })).toHaveAttribute("href", /^https:\/\/wa\.me\/919876543210\?text=.*mohan%40okhdfcbank/);

  // A payment opens its receipt.
  await page.getByRole("button", { name: "Record a payment from Neha Gupta" }).click();
  const pay = page.getByRole("form", { name: "Record a payment" });
  await expect(pay.getByLabel("Amount (₹)")).toHaveValue("16000");
  await pay.getByLabel("Amount (₹)").fill("10000");
  await pay.getByLabel("Reference (optional)").fill("412345678901");
  await pay.getByRole("button", { name: "Save payment" }).click();
  await expect(page.getByRole("heading", { name: "Receipt MM-0001" })).toBeVisible();
  await expect(page.getByText("₹10,000")).toBeVisible();
  await expect(page.getByRole("link", { name: /Share on WhatsApp/ })).toHaveAttribute("href", /wa\.me\/919876543210/);
  const receiptUrl = new URL(page.url()).pathname;

  // A charge, a discount, then voiding a payment puts the dues back.
  await page.goto(`${pgUrl}/money`);
  await expect(page.getByRole("list", { name: "Dues" })).toContainText("₹6,000");
  await page.getByRole("button", { name: "Charge or discount" }).click();
  const charge = page.getByRole("form", { name: "Add a charge or discount" });
  await charge.getByLabel("Tenant").selectOption({ index: 1 }); // the only tenant, after "Choose a tenant"
  await charge.getByLabel("What for").fill("Electricity, November");
  await charge.getByLabel("Amount (₹)").fill("850");
  await charge.getByRole("button", { name: "Add" }).click();
  await expect(page.getByRole("list", { name: "Dues" })).toContainText("₹6,850");

  await page.getByRole("button", { name: "Record payment" }).first().click();
  const second = page.getByRole("form", { name: "Record a payment" });
  await second.getByLabel("Tenant").selectOption({ index: 1 }); // the only tenant, after "Choose a tenant"
  await second.getByLabel("Amount (₹)").fill("850");
  await second.getByLabel("Method").selectOption("Cash");
  await second.getByRole("button", { name: "Save payment" }).click();
  await expect(page.getByRole("heading", { name: "Receipt MM-0002" })).toBeVisible();
  await page.goto(`${pgUrl}/money`);
  await page.getByRole("tab", { name: "Payments" }).click();
  page.once("dialog", (dialog) => dialog.accept("Entered twice"));
  await page.getByRole("button", { name: "Void payment MM-0002" }).click();
  await expect(page.getByText("Voided.")).toBeVisible();
  await page.getByRole("tab", { name: /Dues/ }).click();
  await expect(page.getByRole("list", { name: "Dues" })).toContainText("₹6,850");

  // The tenant sees what she owes, the UPI QR and her receipt.
  const tenantPage = await openPage();
  await signIn(tenantPage, "Neha Gupta", { email: tenantEmail });
  await tenantPage.goto(`/me/${pgId}`);
  await expect(tenantPage.getByText(/You owe ₹6,850/)).toBeVisible();
  await expect(tenantPage.getByRole("img", { name: "UPI QR code" })).toBeVisible();
  await tenantPage.getByRole("list", { name: "My receipts" }).getByRole("link", { name: "MM-0001" }).click();
  await expect(tenantPage.getByRole("heading", { name: "Receipt MM-0001" })).toBeVisible();

  // Nobody else can open the receipt.
  const stranger = await openPage();
  await signIn(stranger, "Someone Else");
  await stranger.goto(receiptUrl);
  await expect(stranger.getByText("You don't have access to this PG")).toBeVisible();

  // Rent rules: a fixed day of the month.
  await page.goto(`${pgUrl}/settings`);
  const rules = page.getByRole("form", { name: "Rent rules" });
  await rules.getByLabel("Rent is due").selectOption("fixedDay");
  await rules.getByLabel("Day of the month").fill("5");
  await rules.getByRole("button", { name: "Save rent rules" }).click();
  await expect(rules.getByRole("status")).toHaveText("Saved.");
});
