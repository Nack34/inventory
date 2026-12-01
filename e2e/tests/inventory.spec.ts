import { expect, test } from "@playwright/test";
import { login, productRow } from "./helpers";

test.beforeEach(async ({ page }) => {
  await login(page);
});

test("dashboard summarises the seeded inventory", async ({ page }) => {
  const tile = (name: string) => page.locator(".tile").filter({ hasText: name }).locator("strong");
  await expect(tile("Products")).toHaveText("5");
  await expect(tile("Low stock")).toHaveText("2");
  const restock = page.getByRole("table");
  await expect(restock).toContainText("MS-002");
  await expect(restock).toContainText("HD-005");
  await expect(restock).not.toContainText("KB-001");
});

test("create a product and find it with search and filters", async ({ page }) => {
  const sku = `E2E-${Date.now().toString().slice(-6)}`;
  await page.getByRole("link", { name: "Products", exact: true }).click();
  await page.getByRole("button", { name: "New product" }).click();
  await page.getByLabel("SKU", { exact: true }).fill(sku.toLowerCase()); // the API normalises SKUs to upper case
  await page.getByLabel("Name", { exact: true }).fill("Webcam 1080p");
  await page.getByRole("combobox", { name: "Category", exact: true }).selectOption({ label: "Peripherals" });
  await page.getByLabel("Unit price").fill("39000");
  await page.getByLabel("Minimum stock").fill("2");
  await page.getByRole("button", { name: "Save" }).click();

  await page.getByLabel("Search products").fill("webcam");
  await expect(productRow(page, sku)).toBeVisible();
  await expect(productRow(page, sku)).toContainText("low"); // 0 units ≤ minimum 2

  await page.getByLabel("Search products").fill("");
  await page.getByLabel("Filter by category").selectOption({ label: "Displays" });
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(productRow(page, "MN-003")).toBeVisible();
});

test("stock movements update stock, refuse overdrafts and land in the audit log", async ({ page }) => {
  await page.getByRole("link", { name: "Products", exact: true }).click();
  const row = productRow(page, "CB-004");
  const stockCell = row.locator("td").nth(4);
  const before = Number((await stockCell.innerText()).trim().split(/\s/)[0]);

  // Taking out more than there is: the API refuses and the dialog explains why.
  await row.getByRole("button", { name: "− Out" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Quantity").fill(String(before + 1));
  await dialog.getByLabel("Reason").fill("Too many");
  await dialog.getByRole("button", { name: "Confirm" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(stockCell).toContainText(String(before));

  // A valid movement in.
  await row.getByRole("button", { name: "+ In" }).click();
  await dialog.getByLabel("Quantity").fill("15");
  await dialog.getByLabel("Reason").fill("E2E purchase");
  await dialog.getByRole("button", { name: "Confirm" }).click();
  await expect(dialog).toBeHidden();
  await expect(stockCell).toContainText(String(before + 15));

  await page.getByRole("link", { name: "Movements", exact: true }).click();
  const latest = page.locator("tbody tr").first();
  await expect(latest).toContainText("CB-004");
  await expect(latest).toContainText("E2E purchase");
  await expect(latest).toContainText("demo");
});
