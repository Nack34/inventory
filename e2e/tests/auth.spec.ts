import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("protected pages redirect to login", async ({ page }) => {
  await page.goto("/products");
  await expect(page).toHaveURL(/\/login/);
});

test("wrong password shows an error and keeps you out", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Username").fill("demo");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toHaveText("Wrong username or password");
  await expect(page).toHaveURL(/\/login/);
});

test("log in, survive a reload, log out", async ({ page }) => {
  await login(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
});
