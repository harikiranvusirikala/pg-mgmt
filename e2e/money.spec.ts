import { expect, hasDatabase, test } from "./fixtures";
import { addRoomsViaUi, createPgViaUi } from "./helpers";

test.skip(!hasDatabase, "needs MONGODB_URI");

test("dues, payments with receipts, charges, voids, the tenant's UPI payment and rent rules", async ({ page, signIn, openPage }, testInfo) => {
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
  await checkIn.getByLabel("Deposit (₹, optional)").fill("10000");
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
  // Copy UPI ID and Save QR: for amounts an app refuses by link (CRED above ₹2,000).
  await tenantPage.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await tenantPage.getByRole("button", { name: "Copy UPI ID" }).click();
  await expect(tenantPage.getByText("UPI ID copied: mohan@okhdfcbank")).toBeVisible();
  expect(await tenantPage.evaluate(() => navigator.clipboard.readText())).toBe("mohan@okhdfcbank");
  if (testInfo.project.name === "desktop") {
    const save = tenantPage.getByRole("link", { name: "Save QR" });
    await expect(save).toHaveAttribute("download", "upi-qr.png");
    await expect(save).toHaveAttribute("href", /^data:image\/png;base64,/);
  }
  if (testInfo.project.name === "phone") {
    // iPhones have no chooser for a plain upi:// link, so each app has its own button (owner report: it opened WhatsApp).
    const payWith = tenantPage.getByRole("group", { name: "Pay ₹6,850 with" });
    await expect(payWith.getByRole("link", { name: "Google Pay" })).toHaveAttribute("href", /^tez:\/\/upi\/pay\?pa=mohan%40okhdfcbank&.*am=6850\.00/);
    await expect(payWith.getByRole("link", { name: "PhonePe" })).toHaveAttribute("href", /^phonepe:\/\/pay\?pa=/);
    await expect(payWith.getByRole("link", { name: "Paytm" })).toHaveAttribute("href", /^paytmmp:\/\/pay\?pa=/);
    // CRED takes payment links only up to ₹2,000: shown, with the limit and the way round it.
    await expect(payWith.getByRole("link", { name: /^CRED\s*up to ₹2,000$/ })).toHaveAttribute("href", /^credpay:\/\/upi\/pay\?pa=/);
    await expect(payWith).toContainText("CRED takes a payment link only up to ₹2,000. For more, copy the UPI ID and pay it in the app.");
    await expect(tenantPage.getByRole("button", { name: "Save QR" })).toBeVisible(); // the share sheet, to save it to Photos
    await expect(payWith.getByRole("link", { name: "Amazon Pay" })).toHaveAttribute("href", /^amazonpay:\/\/upi\/pay\?pa=/);
    await expect(payWith.getByRole("link", { name: "Another UPI app" })).toHaveAttribute("href", /^upi:\/\/pay\?pa=/);
    await expect(tenantPage.getByRole("link", { name: "Pay ₹6,850 with a UPI app" })).toHaveCount(0);

    // Android: the same tiles, each the app's own scheme as an intent naming its package (Chrome did
    // nothing with a plain upi:// link; a upi intent naming PhonePe opened the Play Store).
    const android = await openPage({ userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" });
    await android.context().addCookies(await tenantPage.context().cookies()); // the same tenant, signed in
    await android.goto(`/me/${pgId}`);
    const androidPay = android.getByRole("group", { name: "Pay ₹6,850 with" });
    await expect(androidPay.getByRole("link", { name: "Google Pay" })).toHaveAttribute("href", /^intent:\/\/upi\/pay\?pa=mohan%40okhdfcbank&.*#Intent;scheme=tez;package=com\.google\.android\.apps\.nbu\.paisa\.user;end$/);
    await expect(androidPay.getByRole("link", { name: "PhonePe" })).toHaveAttribute("href", /^intent:\/\/pay\?pa=.*#Intent;scheme=phonepe;package=com\.phonepe\.app;end$/);
    await expect(androidPay.getByRole("link", { name: "Another UPI app" })).toHaveAttribute("href", /^intent:\/\/pay\?.*#Intent;scheme=upi;end$/);
    await expect(android.getByRole("link", { name: "Save QR" })).toHaveAttribute("download", "upi-qr.png");
  }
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

test("paid at check-in: the first rent and the deposit become one payment with a receipt", async ({ page, signIn }) => {
  await signIn(page, "Owner Pavan");
  const pgUrl = await createPgViaUi(page, "Pavan Paying Guest");
  await addRoomsViaUi(page, pgUrl, "2", "201", 3, "6000"); // the room's rent fills in the rent
  await page.goto(`${pgUrl}/tenants`);
  await page.getByRole("button", { name: "Add tenant" }).click();
  const add = page.getByRole("form", { name: "Add tenant" });
  await add.getByLabel("Name").fill("Ravi Teja");
  await add.getByRole("button", { name: "Add tenant" }).click();
  await page.getByRole("button", { name: "Check in" }).click();
  const checkIn = page.getByRole("form", { name: "Check in Ravi Teja" });
  await checkIn.getByLabel("Room").selectOption({ label: "201 (0/3)" });
  await expect(checkIn.getByLabel("Monthly rent (₹)")).toHaveValue("6000");
  // Required and optional read differently, and nothing greyed out looks like a value.
  await expect(checkIn.getByLabel("Deposit (₹, optional)")).toHaveValue("");
  await expect(checkIn.getByLabel("Deposit (₹, optional)")).not.toHaveAttribute("placeholder");
  await expect(checkIn.getByRole("checkbox", { name: /^Deposit/ })).toBeDisabled(); // nothing to pay yet
  await checkIn.getByLabel("Deposit (₹, optional)").fill("5000");
  await checkIn.getByRole("checkbox", { name: /^First month's rent · ₹6,000/ }).click();
  await checkIn.getByRole("checkbox", { name: /^Deposit · ₹5,000/ }).click();
  await expect(checkIn.getByRole("status")).toHaveText("₹11,000 recorded as paid, with a receipt");
  await checkIn.getByLabel("Paid by").selectOption("Cash");
  await page.screenshot({ path: `test-results/screens/${test.info().project.name}-check-in-paid.png`, animations: "disabled" });
  await checkIn.getByRole("button", { name: "Check in" }).click();
  await expect(page.getByText(/^Checked in\. ₹11,000 recorded as paid, receipt PPG-0001\.$/)).toBeVisible();

  // Nothing is owed, and the payment is in the history with its receipt.
  await page.goto(`${pgUrl}/money`);
  await expect(page.getByText("Nobody owes anything")).toBeVisible();
  await page.getByRole("tab", { name: "Payments" }).click();
  const payments = page.getByRole("list", { name: "Payments" });
  await expect(payments).toContainText("Ravi Teja");
  await expect(payments).toContainText("₹11,000");
  await expect(payments).toContainText("PPG-0001");

  // Deleting a tenant (owner request): the confirmation lists what goes, then it's as if they were never here.
  await page.goto(`${pgUrl}/tenants`);
  await page.getByRole("link", { name: /Ravi Teja/ }).first().click();
  await page.getByRole("button", { name: "Delete tenant" }).click();
  const confirm = page.getByRole("dialog", { name: "Delete Ravi Teja?" });
  const goes = confirm.getByRole("list", { name: "What is deleted" });
  await expect(goes).toContainText("1 stay, including now in room 201: that bed becomes free");
  await expect(goes).toContainText("1 payment (₹11,000), receipts PPG-0001");
  await confirm.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Ravi Teja deleted.")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${pgUrl}/tenants$`));
  await expect(page.getByRole("heading", { level: 1, name: "Tenants" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Ravi Teja/ })).toHaveCount(0); // only the "deleted" message names them
  await page.goto(`${pgUrl}/money`);
  await page.getByRole("tab", { name: "Payments" }).click();
  await expect(page.getByText("No payments")).toBeVisible();
  await page.goto(`${pgUrl}/rooms`);
  await expect(page.getByRole("button", { name: /^Room 201\s*,\s*3 free/ })).toBeVisible();
});

test("delete someone waiting for a room, from the list", async ({ page, signIn }, testInfo) => {
  test.skip(testInfo.project.name === "phone", "the list's quick actions are in the computer table; phones use the tenant's page");
  await signIn(page, "Owner Waheed");
  const pgUrl = await createPgViaUi(page, "Waheed Waiting PG");
  await page.goto(`${pgUrl}/tenants`);
  await page.getByRole("button", { name: "Add tenant" }).click();
  const add = page.getByRole("form", { name: "Add tenant" });
  await add.getByLabel("Name").fill("Wanda Wait");
  await add.getByRole("button", { name: "Add tenant" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Wanda Wait" })).toBeVisible(); // saved: their page opens
  await page.goto(`${pgUrl}/tenants`);
  await page.getByRole("tab", { name: /Waiting/ }).click();
  await page.getByRole("button", { name: "Delete Wanda Wait" }).click();
  const confirm = page.getByRole("dialog", { name: "Delete Wanda Wait?" });
  await expect(confirm).toContainText("They never stayed here, so only their details go.");
  await confirm.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Wanda Wait deleted.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Wanda Wait/ })).toHaveCount(0);
});
