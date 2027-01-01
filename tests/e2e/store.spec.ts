import { expect, test } from "@playwright/test";
import { checkoutUrl, createProduct, row, stubImages, uniqueName } from "./helpers";

test.beforeEach(({ context }) => stubImages(context));

test("home leads to the collection and to WhatsApp", async ({ page }) => {
  await page.goto("/");
  const inquiry = page.getByRole("link", { name: "Ask us on WhatsApp" });
  await expect(inquiry).toHaveAttribute("href", /^https:\/\/wa\.me\/2348012345678\?text=Hello%20TMB/);
  await page.getByRole("link", { name: "Explore Collection" }).click();
  await expect(page.getByRole("heading", { name: "The collection" })).toBeVisible();
});

test("search, filter and sort", async ({ page, isMobile }) => {
  await page.goto("/shop");
  await page.getByLabel("Search abayas by name").fill("velvet");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page).toHaveURL(/q=velvet/);
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page).not.toHaveURL(/q=/);

  if (isMobile) await page.getByRole("button", { name: "Filter" }).click();
  const filters = isMobile ? page.getByRole("dialog") : page.getByRole("complementary", { name: "Filters" });
  await filters.getByLabel("Navy", { exact: true }).check();
  await filters.getByText("54", { exact: true }).click();
  await expect(page).toHaveURL(/colour=Navy&size=54/);
  if (isMobile) await filters.getByRole("button", { name: "Show 1 abaya" }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  if (isMobile) await page.getByRole("button", { name: "Filter (2)" }).click();
  await filters.getByLabel("Navy", { exact: true }).uncheck();
  await filters.getByLabel("Lilac", { exact: true }).check();
  await expect(page.locator("article")).toHaveCount(1);
  await filters.getByLabel("Available now").check();
  await expect(page.getByText("No abayas match those choices")).toHaveCount(1);
  await filters.getByRole("button", { name: /^Clear/ }).click();
  await filters.getByLabel("From").fill("90000");
  await filters.getByRole("button", { name: "Apply price" }).click();
  await expect(page).toHaveURL(/min=90000/);
  if (isMobile) await page.keyboard.press("Escape");
  await expect(page.getByRole("article").filter({ hasText: "Mint Embroidered" })).toBeVisible();
  await expect(page.getByRole("article").filter({ hasText: "Velvet" })).toHaveCount(0);

  await page.goto("/shop?max=60000&q=abaya");
  await page.getByLabel("Sort by").selectOption("price-asc");
  await expect(page).toHaveURL(/sort=price-asc/);
  await expect(page.getByRole("article").first()).toBeVisible();
  await expect(async () => {
    const prices = (await page.getByRole("article").allInnerTexts()).map((t) => Number(t.match(/₦([\d,]+)/)![1].replace(/,/g, "")));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  }).toPass();
});

test("a large collection is split into pages that keep the filters", async ({ page, isMobile }) => {
  await page.goto("/shop?q=paged&sort=price-asc");
  await expect(page.getByText("30 abayas", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(12);
  const pages = page.getByRole("navigation", { name: "Pages" });
  const seen = new Set(await page.getByRole("article").getByRole("heading").allInnerTexts());

  if (isMobile) await pages.getByRole("link", { name: "Next page" }).click();
  else await pages.getByRole("link", { name: "Page 2", exact: true }).click();
  await expect(page).toHaveURL(/q=paged&sort=price-asc&page=2/);
  await expect(page.getByRole("article").first()).toContainText("Paged 13");
  for (const name of await page.getByRole("article").getByRole("heading").allInnerTexts()) seen.add(name);
  await pages.getByRole("link", { name: "Next page" }).click();
  await expect(page.getByRole("article")).toHaveCount(6);
  for (const name of await page.getByRole("article").getByRole("heading").allInnerTexts()) seen.add(name);
  expect(seen.size).toBe(30);
  await expect(pages.getByRole("link", { name: "Next page" })).toHaveCount(0);

  // A new search starts again from the first page.
  await page.getByLabel("Sort by").selectOption("price-desc");
  await expect(page).not.toHaveURL(/page=/);
  await expect(page.getByRole("article").first()).toContainText("Paged 30");

  // A page that no longer exists falls back to the last one.
  await page.goto("/shop?q=paged&page=99");
  await expect(page.getByRole("article")).toHaveCount(6);
});

test("odd URLs and unknown products are handled", async ({ page }) => {
  await page.goto("/shop?min=abc&page=-4&sort=%27;--&colour=%00");
  await expect(page.getByRole("heading", { name: "The collection" })).toBeVisible();
  const response = await page.goto("/abaya/does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "See the collection" })).toBeVisible();
});

test("sold-out abayas are labelled and cannot be bought", async ({ page }) => {
  await page.goto("/shop?q=lilac");
  await expect(page.getByText("SOLD OUT", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Lilac Print Abaya" }).click();
  await expect(page.getByRole("button", { name: "Sold out" })).toBeDisabled();
  const href = await page.getByRole("link", { name: "Ask when it will be back" }).getAttribute("href");
  expect(new URL(href!).searchParams.get("text")).toContain("Lilac Print Abaya (Product ID: TMB-002)");
});

test("order several abayas on WhatsApp", async ({ page }) => {
  await page.goto("/abaya/beaded-black-abaya");
  await expect(page.getByRole("radio")).toHaveCount(0);
  await expect(page.getByRole("definition").filter({ hasText: "Black" })).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: "52, 54, 58, 60" })).toBeVisible();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByText("This abaya is in your cart.")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: "Add to cart" })).toHaveCount(0);

  await page.goto("/abaya/taupe-belted-abaya");
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("link", { name: "View cart" }).click();

  await expect(page.getByText("₦123,000")).toBeVisible();
  await page.reload();
  await expect(page.getByText("₦123,000")).toBeVisible();
  await expect(page.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();

  const url = await checkoutUrl(page);
  expect(url.pathname).toBe("/2348012345678");
  const text = url.searchParams.get("text")!;
  expect(text).toContain("1. Beaded Black Abaya\n   - Product ID: TMB-011\n   - Colour: Black\n   - Available sizes: 52, 54, 58, 60\n   - Quantity: 1\n   - Price: ₦55,000\n");
  expect(text).toContain("2. Taupe Belted Abaya\n   - Product ID: TMB-012\n   - Colour: Taupe\n   - Available sizes: 52, 54, 56, 60\n   - Quantity: 1\n   - Price: ₦68,000");
  expect(text).toContain("Total: ₦123,000");

  // Opening WhatsApp is not an order: the cart must still be there afterwards.
  await page.goto("/cart");
  await expect(page.getByText("₦123,000")).toBeVisible();
  await page.getByRole("button", { name: "Remove Beaded" }).click();
  await expect(page.getByRole("region", { name: "Order" }).getByText("₦68,000")).toBeVisible();
  await page.getByRole("button", { name: "Remove Taupe" }).click();
  await expect(page.getByText("Nothing here yet.")).toBeVisible();
});

test("a tampered price never reaches the message", async ({ page }) => {
  await page.goto("/abaya/pearl-edge-abaya");
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByText("This abaya is in your cart.")).toBeVisible();
  // Block the background refresh so checkout itself must catch the wrong price.
  await page.goto("/cart");
  await expect(page.getByRole("button", { name: "Proceed to WhatsApp" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const raw = localStorage.getItem("tmb-cart-v2")!;
    localStorage.setItem("tmb-cart-v2", raw.replace("72000", "5"));
    window.dispatchEvent(new StorageEvent("storage"));
  });
  await expect(page.getByRole("region", { name: "Order" }).getByText("₦5", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Proceed to WhatsApp" }).click();
  await expect(page.getByText("The price is now ₦72,000.")).toBeVisible();
  const url = await checkoutUrl(page);
  expect(url.searchParams.get("text")).toContain("Total: ₦72,000");
});

test("both WhatsApp lines can be used", async ({ page }) => {
  await page.goto("/contact");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "0801 234 5678" })).toHaveAttribute("href", /wa\.me\/2348012345678/);
  await expect(main.getByRole("link", { name: "0704 000 0000" })).toHaveAttribute("href", /wa\.me\/2347040000000/);

  await page.goto("/abaya/pearl-edge-abaya");
  await expect(page.getByText("Thrift (pre-owned)")).toBeVisible();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("link", { name: "View cart" }).click();
  const url = await checkoutUrl(page, "Or send to 0704 000 0000");
  expect(url.pathname).toBe("/2347040000000");
  expect(url.searchParams.get("text")).toContain("Pearl Edge Abaya");
});

test("a corrupt saved cart does not break the page", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("tmb-cart-v2", '{"nope":'));
  await page.goto("/cart");
  await expect(page.getByText("Nothing here yet.")).toBeVisible();
});

test("pieces that sell out while in the cart block checkout", async ({ page, browser }) => {
  const name = uniqueName("Vanishing");
  const { admin, slug } = await createProduct(browser, name);
  await page.goto(`/abaya/${slug}`);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("link", { name: "View cart" }).click();
  await expect(page.getByRole("button", { name: "Proceed to WhatsApp" })).toBeEnabled();
  await page.waitForLoadState("networkidle");

  await row(admin, name).getByRole("button", { name: "Mark sold out" }).click();
  await expect(row(admin, name).getByRole("button", { name: "Mark available" })).toBeVisible();

  await page.getByRole("button", { name: "Proceed to WhatsApp" }).click();
  await expect(page.getByText("No longer available. Remove it to continue.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Proceed to WhatsApp" })).toBeDisabled();
  await admin.context().close();
});
