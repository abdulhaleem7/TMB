import { expect, test } from "@playwright/test";
import { ADMIN_STATE } from "./env";
import { cloudinaryAssets, createProduct, fillProduct, PHOTOS, row, stubImages, uniqueName } from "./helpers";

test.use({ storageState: ADMIN_STATE });
test.beforeEach(({ context }) => stubImages(context));

test("create, edit and delete an abaya with photos", async ({ page, browser }) => {
  test.slow(); // The longest journey here; the default limit is tight when every worker is busy.
  const name = uniqueName("Emerald");
  await page.goto("/admin/products/new");
  await page.getByRole("button", { name: "Add abaya" }).click();
  await expect(page.getByText("Enter the abaya's name.").first()).toBeVisible();

  await fillProduct(page, { name, price: "61,500", colour: "emerald", sizes: "54, 52" });
  const picker = page.locator('input[type="file"]');
  await picker.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hi") });
  await expect(page.getByText("notes.txt is not a JPG, PNG or WebP photo.")).toBeVisible();
  await picker.setInputFiles({ name: "broken.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a jpeg") });
  await picker.setInputFiles(PHOTOS.slice(0, 2));
  await page.getByRole("button", { name: "Add abaya" }).click();
  await expect(page.getByText("Photo 1 could not be opened").first()).toBeVisible();
  await page.getByRole("button", { name: "Remove photo 1" }).click();
  await page.getByRole("button", { name: "Make photo 2 the main photo" }).click();
  await page.getByRole("button", { name: "Move photo 2 earlier" }).click();
  await page.getByRole("button", { name: "Add abaya" }).click();
  await expect(page).toHaveURL(/\/admin\/products$/);
  await expect(row(page, name)).toContainText("₦61,500");
  await expect(row(page, name)).toContainText("Available");

  const shopper = await (await browser.newContext()).newPage();
  await stubImages(shopper.context());
  const path = `/abaya/${name.toLowerCase().replace(/ /g, "-")}`;
  await shopper.goto(path);
  await expect(shopper.getByRole("img", { name: /photo \d of 2/ })).toHaveCount(2);
  await expect(shopper.locator('meta[property="og:image"]')).toHaveAttribute("content", /^https:\/\/res\.cloudinary\.com\/test-cloud\/image\/upload\/f_jpg/);
  await expect(shopper.getByRole("definition").filter({ hasText: "Emerald" })).toBeVisible();
  await expect(shopper.getByRole("definition").filter({ hasText: "52, 54" })).toBeVisible();
  const mainPhoto = await shopper.getByRole("img", { name: "photo 1 of 2" }).getAttribute("src");

  // Edit: rename, reprice, swap a photo, change the colour, drop a size.
  await row(page, name).getByRole("link", { name: "Edit" }).click();
  await expect(page.getByLabel("Description")).toHaveValue("Made for the tests.");
  await expect(page.getByLabel("Colour", { exact: true })).toHaveValue("Emerald");
  const mainId = mainPhoto!.match(/tmb\/products\/\w+/)![0];
  await expect(page.getByRole("listitem").filter({ hasText: "Main photo" }).getByRole("img")).toHaveAttribute("src", new RegExp(mainId));
  await page.getByLabel("Name", { exact: true }).fill(`${name} II`);
  await page.getByLabel("Price in Naira").fill("70000");
  await page.getByLabel("Colour", { exact: true }).fill("dark green");
  await page.getByRole("button", { name: "Remove size 54" }).click();
  await page.getByRole("button", { name: "Remove photo 1" }).click();
  await picker.setInputFiles(PHOTOS[2]);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/admin\/products$/);
  expect(await cloudinaryAssets()).not.toContain(mainId);

  await shopper.goto(path); // The shared link keeps working after a rename.
  await expect(shopper.getByRole("heading", { name: `${name} II` })).toBeVisible();
  await expect(shopper.getByText("₦70,000")).toBeVisible();
  await expect(shopper.getByRole("definition").filter({ hasText: "Dark Green" })).toBeVisible();
  await expect(shopper.getByRole("definition").filter({ hasText: /^52$/ })).toBeVisible();
  const ids = (await shopper.getByRole("img", { name: /photo \d of 2/ }).evaluateAll((all) => all.map((i) => (i as HTMLImageElement).src)))
    .map((src) => src.match(/tmb\/products\/\w+/)![0]);
  expect(new Set(ids).size).toBe(2);
  const stored = await cloudinaryAssets();
  for (const id of ids) expect(stored).toContain(id);

  await row(page, name).getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
  await expect(row(page, name)).toBeVisible();
  await row(page, name).getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete abaya" }).click();
  await expect(row(page, name)).toHaveCount(0);
  expect((await shopper.goto(path))?.status()).toBe(404);
  await expect(async () => {
    const left = await cloudinaryAssets();
    expect(ids.some((id) => left.includes(id))).toBe(false);
  }).toPass();
  await shopper.context().close();
});

test("hide and restore, keeping sold-out status", async ({ page, browser }) => {
  const name = uniqueName("Hideaway");
  const { admin, slug } = await createProduct(browser, name);
  await admin.context().close();
  await page.goto("/admin/products");
  await row(page, name).getByRole("button", { name: "Mark sold out" }).click();
  await expect(row(page, name)).toContainText("Sold out");
  await row(page, name).getByRole("button", { name: "Hide" }).click();
  await expect(row(page, name).getByRole("button", { name: "Restore" })).toBeVisible();
  expect((await page.request.get(`/abaya/${slug}`)).status()).toBe(404);
  expect(await (await page.request.get("/shop")).text()).not.toContain(name);

  await page.goto("/admin/products?view=hidden");
  await row(page, name).getByRole("button", { name: "Restore" }).click();
  await expect(row(page, name)).toHaveCount(0);
  await page.goto(`/abaya/${slug}`);
  await expect(page.getByText("SOLD OUT", { exact: true })).toBeVisible();
});

test("two abayas with the same name get their own links", async ({ browser }) => {
  const name = uniqueName("Twin");
  const first = await createProduct(browser, name);
  const second = await createProduct(browser, name);
  expect((await first.admin.request.get(`/abaya/${first.slug}-2`)).status()).toBe(200);
  await first.admin.context().close();
  await second.admin.context().close();
});

test("the product list is paged", async ({ page }) => {
  await page.goto("/admin/products?q=paged");
  await expect(page.getByRole("link", { name: "Edit" })).toHaveCount(20);
  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page).toHaveURL(/q=paged&page=2/);
  await expect(page.getByRole("link", { name: "Edit" })).toHaveCount(10);
});

test("overview counts add up", async ({ page }) => {
  await page.goto("/admin");
  const value = async (label: string) =>
    Number(await page.locator("dl > div").filter({ hasText: label }).locator("dd").innerText());
  expect(await value("Total abayas")).toBe((await value("Available")) + (await value("Sold out")) + (await value("Hidden")));
  await expect(page.getByRole("heading", { name: "Recently added" })).toBeVisible();
});
