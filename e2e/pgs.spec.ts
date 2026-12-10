import { expect, hasDatabase, test } from "./fixtures";

test.skip(!hasDatabase, "needs MONGODB_URI");

test("create a PG, invite an admin who accepts, transfer ownership, then delete it", async ({ browser, page, signIn }) => {
  const owner = await signIn(page, "Owner Uma");
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Create a PG" }).first().click();
  const create = page.getByRole("form", { name: "Create a PG" });
  await create.getByLabel("PG name").fill("Uma Residency");
  await create.getByRole("button", { name: "Create PG" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Today" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Get started" }).or(page.getByText("Get started"))).toBeVisible();
  const pgUrl = new URL(page.url()).pathname;

  // Invite an admin by Gmail; they see it on their dashboard and accept.
  await page.goto(`${pgUrl}/settings`);
  const adminEmail = `admin.${Date.now()}@example.com`;
  await page.getByRole("textbox", { name: "Invite an admin" }).fill(adminEmail);
  await page.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByRole("status")).toContainText(`Invited ${adminEmail}`);
  await expect(page.getByRole("list", { name: "Invites waiting" })).toContainText(adminEmail);

  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await signIn(adminPage, "Admin Arjun", { email: adminEmail });
  await adminPage.goto("/dashboard");
  await adminPage.getByRole("button", { name: "Accept the invite to Uma Residency" }).click();
  await expect(adminPage.getByRole("heading", { level: 1, name: "Today" })).toBeVisible();
  await expect(adminPage).toHaveURL(pgUrl);

  // The owner hands the PG to the admin.
  await page.reload();
  await expect(page.getByRole("list", { name: "People" })).toContainText("Admin Arjun");
  await page.getByRole("button", { name: "Transfer ownership…" }).click();
  const transfer = page.getByRole("form", { name: "Transfer ownership" });
  await transfer.getByLabel("New owner").selectOption({ label: "Admin Arjun" });
  await transfer.getByLabel("Type Uma Residency to confirm").fill("Uma Residency");
  await transfer.getByRole("button", { name: "Transfer ownership" }).click();
  await expect(page.getByText("Ownership transferred. You're now an admin.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ownership" })).toHaveCount(0);

  // The new owner deletes it; the old owner (now an admin) loses access.
  await adminPage.goto(`${pgUrl}/settings`);
  await adminPage.getByRole("button", { name: "Delete PG…" }).click();
  const del = adminPage.getByRole("form", { name: "Delete Uma Residency?" });
  await expect(del.getByRole("button", { name: "Delete PG" })).toBeDisabled();
  await del.getByLabel("Type Uma Residency to confirm").fill("Uma Residency");
  await del.getByRole("button", { name: "Delete PG" }).click();
  await expect(adminPage).toHaveURL("/dashboard");
  await page.goto(pgUrl);
  await expect(page.getByText("You don't have access to this PG")).toBeVisible();
  expect(owner.name).toBe("Owner Uma");
  await adminContext.close();
});

test("a stranger sees the same no-access page for someone else's PG and for none", async ({ page, signIn, browser }) => {
  await signIn(page, "Owner Vik");
  await page.goto("/dashboard?create=1");
  await page.getByLabel("PG name").fill("Vik House");
  await page.getByRole("button", { name: "Create PG" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Today" })).toBeVisible();
  const pgUrl = new URL(page.url()).pathname;

  const other = await browser.newContext();
  const strangerPage = await other.newPage();
  await signIn(strangerPage, "Stranger Sam");
  for (const url of [pgUrl, `${pgUrl}/settings`, "/pg/0123456789abcdef01234567", "/pg/not-an-id"]) {
    await strangerPage.goto(url);
    await expect(strangerPage.getByText("You don't have access to this PG")).toBeVisible();
  }
  await other.close();
});

test("settings: rename the PG and add a UPI ID", async ({ page, signIn }) => {
  await signIn(page, "Owner Wen");
  await page.goto("/dashboard?create=1");
  await page.getByLabel("PG name").fill("Wen Stay");
  await page.getByRole("button", { name: "Create PG" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Today" })).toBeVisible();
  await page.goto(`${new URL(page.url()).pathname}/settings`);
  const general = page.getByRole("form", { name: "General" });
  await general.getByLabel("PG name").fill("Wen Stay Ameerpet");
  await general.getByLabel("UPI ID").fill("not a upi");
  await general.getByRole("button", { name: "Save" }).click();
  await expect(general.getByRole("alert")).toHaveText("Enter a UPI ID like name@okhdfcbank.");
  await general.getByLabel("UPI ID").fill("wen@okhdfcbank");
  await general.getByRole("button", { name: "Save" }).click();
  await expect(general.getByRole("status")).toHaveText("Saved.");
  await page.reload();
  await expect(page.getByRole("button", { name: "Wen Stay Ameerpet" }).filter({ visible: true })).toBeVisible();
});
