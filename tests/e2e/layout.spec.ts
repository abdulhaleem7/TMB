import { expect, test } from "@playwright/test";
import { ADMIN_STATE } from "./env";
import { stubImages } from "./helpers";

test.use({ storageState: ADMIN_STATE });

const PATHS = ["/", "/shop", "/abaya/mint-embroidered-abaya", "/about", "/contact", "/cart", "/admin", "/admin/products", "/admin/products/new", "/admin/products/10/edit", "/admin/settings"];

for (const width of [320, 390, 768, 1024, 1920]) {
  test(`no sideways scrolling or console errors at ${width}px`, async ({ page, context }) => {
    await stubImages(context);
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 800 });
    for (const path of PATHS) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
}
