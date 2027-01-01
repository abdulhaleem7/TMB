import { expect, test } from "@playwright/test";

test("sold-out abayas can be kept out of the shop, and the brand renamed", async ({ page }) => {
  await page.goto("/admin/settings");
  await page.getByLabel("Show sold-out abayas").uncheck();
  await page.getByLabel("Brand name").fill("TMB Lagos");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
  await expect(page.getByLabel("Show sold-out abayas")).not.toBeChecked();
  await page.goto("/shop?q=lilac");
  await expect(page.getByText("No abayas match those choices")).toBeVisible();
  await expect(page.getByRole("link", { name: "TMB Lagos home" })).toBeVisible();
});

test("changing the password signs out other devices", async ({ page, browser }) => {
  // Uses its own login so the shared session is the "other device".
  const context = await browser.newContext({ storageState: undefined });
  const mine = await context.newPage();
  const { ADMIN } = await import("./env");
  await mine.goto("/admin/login");
  await mine.getByLabel("Email").fill(ADMIN.email);
  await mine.getByLabel("Password").fill(ADMIN.password);
  await mine.getByRole("button", { name: "Log in" }).click();
  await expect(mine).toHaveURL(/\/admin$/);
  await mine.goto("/admin/settings");
  await mine.getByLabel("Current password").fill("wrong");
  await mine.getByLabel("New password").fill("a-new-password-1");
  await mine.getByRole("button", { name: "Change password" }).click();
  await expect(mine.getByText("Your current password is not correct.")).toBeVisible();
  await mine.getByLabel("Current password").fill(ADMIN.password);
  await mine.getByLabel("New password").fill("a-new-password-1");
  await mine.getByRole("button", { name: "Change password" }).click();
  await expect(mine.getByText("Password changed.")).toBeVisible();
  await mine.goto("/admin");
  await expect(mine).toHaveURL(/\/admin$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await context.close();
});
