import { expect, test } from "@playwright/test";
import { ADMIN, ADMIN_STATE } from "./env";

test("log in and set the WhatsApp number", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Ask us on WhatsApp" })).toHaveCount(0);

  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Customers cannot order yet")).toBeVisible();

  await page.goto("/admin/settings");
  const first = page.getByLabel("WhatsApp number", { exact: true });
  const second = page.getByLabel("Second WhatsApp number");
  await first.fill("12");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Enter a full phone number")).toBeVisible();
  await first.fill("0801 234 5678");
  await second.fill("+2348012345678");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("This is the same as the first number.")).toBeVisible();
  await second.fill("0704 000 0000");
  await page.getByLabel("Instagram").fill("@tmb.test");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
  await expect(first).toHaveValue("+2348012345678");
  await expect(page.getByLabel("Show sold-out abayas")).toBeChecked();
  await page.context().storageState({ path: ADMIN_STATE });
});
