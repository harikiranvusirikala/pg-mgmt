import { expect, test } from "./fixtures";

const isDark = (page: import("@playwright/test").Page) => page.evaluate(() => document.documentElement.classList.contains("dark"));

test.describe("theme", () => {
  test("follows the device before the first paint", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/dev/ui", { waitUntil: "commit" });
    await page.waitForSelector("html");
    expect(await isDark(page)).toBe(true);
    await page.emulateMedia({ colorScheme: "light" });
    await page.reload();
    expect(await isDark(page)).toBe(false);
  });

  test("remembers Night, and Follow device forgets it", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/dev/ui");
    await page.getByRole("radiogroup", { name: "Theme" }).getByRole("radio", { name: "Night" }).click();
    expect(await isDark(page)).toBe(true);
    await page.reload();
    expect(await isDark(page)).toBe(true);

    await page.getByRole("radiogroup", { name: "Theme" }).getByRole("radio", { name: "Follow device" }).click();
    expect(await isDark(page)).toBe(false);
    await page.reload();
    expect(await isDark(page)).toBe(false);
  });

  test("the account menu offers Day, Night and Follow device", async ({ page }) => {
    await page.goto("/dev/app");
    await page.getByRole("button", { name: "Hari Kiran" }).click();
    const menu = page.getByRole("menu", { name: "Account" });
    await expect(menu.getByRole("menuitemradio")).toHaveText(["Day", "Night", "Follow device"]);
    await menu.getByRole("menuitemradio", { name: "Night" }).click();
    expect(await isDark(page)).toBe(true);
  });
});

test.describe("app shell", () => {
  test("computers get a sidebar", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "phone");
    await page.goto("/dev/app");
    const nav = page.getByRole("navigation", { name: "PG pages" }).filter({ visible: true });
    await expect(nav.getByRole("link")).toHaveText(["Today", "Rooms", "Tenants", "Meals", "Money", "Reports", "Settings"]);
    await expect(nav.getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page");
    await nav.getByRole("link", { name: "Tenants" }).click();
    await expect(page).toHaveURL("/dev/app/tenants");
    await expect(page.getByRole("heading", { level: 1, name: "Tenants" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Tenants" })).toHaveAttribute("aria-current", "page");
  });

  test("phones get a bottom tab bar with More", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "phone");
    await page.goto("/dev/app");
    const bar = page.getByRole("navigation", { name: "PG pages" }).filter({ visible: true });
    await expect(bar.getByRole("link")).toHaveText(["Today", "Tenants", "Rooms", "Money"]);
    // Touch targets: every tab is at least 44 px tall.
    for (const box of await bar.getByRole("link").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) {
      expect(box).toBeGreaterThanOrEqual(44);
    }
    await bar.getByRole("button", { name: "More" }).click();
    const more = page.getByRole("dialog", { name: "More" });
    await expect(more.getByRole("link")).toHaveText(["Meals", "Reports", "Settings"]);
    await more.getByRole("link", { name: "Settings" }).click();
    await expect(page).toHaveURL("/dev/app/settings");
    await expect(more).toBeHidden();
  });

  test("phones arrange their tab bar: Today stays first", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "phone");
    await page.goto("/dev/app");
    const bar = page.getByRole("navigation", { name: "PG pages" }).filter({ visible: true });
    await bar.getByRole("button", { name: "More" }).click();
    await page.getByRole("button", { name: "Arrange the tab bar" }).click();
    const sheet = page.getByRole("dialog", { name: "Arrange the tab bar" });
    // Full: nothing more can be added until one is removed.
    await expect(sheet.getByRole("button", { name: "Add Meals to the tab bar" })).toBeDisabled();
    await sheet.getByRole("button", { name: "Remove Rooms from the tab bar" }).click();
    await expect(sheet.getByRole("button", { name: "Save tab bar" })).toBeDisabled();
    await sheet.getByRole("button", { name: "Add Meals to the tab bar" }).click();
    await sheet.getByRole("button", { name: "Move Meals up" }).click();
    await sheet.getByRole("button", { name: "Move Meals up" }).click();
    await expect(sheet.getByRole("button", { name: "Move Meals up" })).toBeDisabled(); // never before Today
    await page.screenshot({ path: "test-results/screens/phone-arrange-tabs.png", animations: "disabled" });
    await sheet.getByRole("button", { name: "Save tab bar" }).click();
    await expect(bar.getByRole("link")).toHaveText(["Today", "Meals", "Tenants", "Money"]);
    await bar.getByRole("button", { name: "More" }).click();
    await expect(page.getByRole("dialog", { name: "More" }).getByRole("link")).toHaveText(["Rooms", "Reports", "Settings"]);
  });

  test("the PG switcher and account menu open", async ({ page }) => {
    await page.goto("/dev/app");
    await page.getByRole("button", { name: "Sri Sai Residency" }).filter({ visible: true }).click();
    await expect(page.getByRole("menu", { name: "Your PGs" }).getByRole("menuitem")).toHaveText(["Sri Sai Residency", "Lakshmi Ladies Hostel", "All PGs", "Create a PG"]);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Hari Kiran" }).click();
    await expect(page.getByRole("menu", { name: "Account" })).toContainText("owner@example.com");
  });

  test("the tenants list searches by name or room", async ({ page }) => {
    await page.goto("/dev/app/tenants");
    const search = page.getByRole("searchbox", { name: "Search name or room" });
    await search.fill("503");
    const panel = page.getByRole("tabpanel");
    await expect(panel.getByText("Mohammed Irfan").filter({ visible: true })).toBeVisible();
    await expect(panel.getByText("Ravi Kumar").filter({ visible: true })).toHaveCount(0);
    await search.fill("zzz");
    await expect(panel.getByText("No tenants match")).toBeVisible();
  });
});

test.describe("design gallery", () => {
  test("is never indexed", async ({ page }) => {
    await page.goto("/dev/ui");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  // Full-page pictures for reviewing the look (test-results/screens), in both themes. Not compared
  // with stored pictures: fonts differ between the owner's Mac and CI.
  for (const [name, path] of [["gallery", "/dev/ui"], ["today", "/dev/app"], ["tenants", "/dev/app/tenants"]] as const) {
    for (const scheme of ["light", "dark"] as const) {
      test(`screenshot: ${name} (${scheme})`, async ({ page }, testInfo) => {
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await page.screenshot({ path: `test-results/screens/${testInfo.project.name}-${name}-${scheme}.png`, fullPage: true, animations: "disabled" });
      });
    }
  }
});
