import { expect, type Page } from "@playwright/test";

export async function login(page: Page, username = "demo", password = "demo12345") {
  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
}

/** The products table row for a SKU. */
export const productRow = (page: Page, sku: string) => page.getByRole("row").filter({ hasText: sku });
