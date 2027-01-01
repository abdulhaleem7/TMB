import { expect, test } from "@playwright/test";

test("photos are resized and actually display", async ({ page }) => {
  await page.goto("/abaya/mint-embroidered-abaya");
  const photos = page.getByRole("region", { name: "Photos" }).getByRole("img");
  await expect(photos).toHaveCount(3);
  for (const photo of await photos.all()) {
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((i) => (i as HTMLImageElement).naturalWidth), { timeout: 20_000 }).toBeGreaterThan(300);
    expect(await photo.evaluate((i) => (i as HTMLImageElement).currentSrc)).toContain("/_next/image");
  }
});
