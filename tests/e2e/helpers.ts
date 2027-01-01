import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { ADMIN_STATE, FAKE_CLOUDINARY } from "./env";

export const PHOTOS = ["src/app/(store)/opengraph-image.jpg", "public/brand/logo.png", "public/brand/signature.png"];

let counter = 0;
export const uniqueName = (base: string) => `${base} ${process.pid}${Date.now().toString(36)}${counter++}`;

const PIXEL = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

/**
 * Keeps tests off the network and skips on-demand photo resizing, which would
 * otherwise dominate the run. photos.spec.ts covers the real thing.
 */
export async function stubImages(context: BrowserContext) {
  await context.route(/res\.cloudinary\.com|\/_next\/image/, (route) =>
    route.fulfill({ contentType: "image/gif", body: PIXEL }),
  );
}

export async function adminPage(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ storageState: ADMIN_STATE });
  await stubImages(context);
  return context.newPage();
}

export async function fillProduct(page: Page, product: { name: string; price: string; colour: string; sizes: string }) {
  await page.getByLabel("Name", { exact: true }).fill(product.name);
  await page.getByLabel("Price in Naira").fill(product.price);
  await page.getByLabel("Description").fill("Made for the tests.");
  await page.getByLabel("Colour", { exact: true }).fill(product.colour);
  await page.getByLabel("Sizes", { exact: true }).fill(product.sizes);
  await page.getByRole("button", { name: "Add sizes" }).click();
}

export async function createProduct(browser: Browser, name: string, price = "45000") {
  const page = await adminPage(browser);
  await page.goto("/admin/products/new");
  await fillProduct(page, { name, price, colour: "Black", sizes: "52, 54" });
  await page.getByRole("button", { name: "Add abaya" }).click();
  await expect(page).toHaveURL(/\/admin\/products$/);
  return { admin: page, slug: name.toLowerCase().replace(/ /g, "-") };
}

export const row = (page: Page, name: string) => page.getByRole("listitem").filter({ hasText: name });

export const cloudinaryAssets = async (): Promise<string[]> => (await fetch(FAKE_CLOUDINARY)).json();

/** Presses checkout and returns the wa.me link the browser was sent to. */
export async function checkoutUrl(page: Page, button = "Proceed to WhatsApp"): Promise<URL> {
  await page.route("https://wa.me/**", (route) => route.fulfill({ contentType: "text/html", body: "WhatsApp" }));
  await page.getByRole("button", { name: button }).click();
  await page.waitForURL("https://wa.me/**");
  return new URL(page.url());
}
