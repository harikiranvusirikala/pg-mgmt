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
