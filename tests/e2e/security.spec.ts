import { expect, request, test } from "@playwright/test";
import { ADMIN, ADMIN_STATE, BASE_URL } from "./env";
import { createProduct, row, stubImages, uniqueName } from "./helpers";

test.beforeEach(({ context }) => stubImages(context));

test("admin pages send visitors to the login page", async ({ page }) => {
  for (const path of ["/admin", "/admin/products", "/admin/products/new", "/admin/products/1/edit", "/admin/settings"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
});

test("admin actions replayed without a session change nothing", async ({ browser }) => {
  const name = uniqueName("Guarded");
  const { admin, slug } = await createProduct(browser, name);
  const captured = admin.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]);
  await row(admin, name).getByRole("button", { name: "Hide" }).click();
  const original = await captured;
  await expect(row(admin, name).getByRole("button", { name: "Restore" })).toBeVisible();
  await row(admin, name).getByRole("button", { name: "Restore" }).click();
  await expect(row(admin, name).getByRole("button", { name: "Hide" })).toBeVisible();

  const headers = { "next-action": original.headers()["next-action"], "content-type": "text/plain;charset=UTF-8", origin: BASE_URL };
  const replay = async (cookie?: string, origin = BASE_URL) => {
    const client = await request.newContext({ baseURL: BASE_URL });
    await client.post("/admin/products", {
      headers: { ...headers, origin, ...(cookie && { cookie }) },
      data: original.postData()!,
      maxRedirects: 0,
      failOnStatusCode: false,
    });
    return (await client.get(`/abaya/${slug}`)).status();
  };
  const session = (await admin.context().cookies()).find((c) => c.name === "tmb_admin")!;
  expect(await replay()).toBe(200);
  expect(await replay("tmb_admin=forged")).toBe(200);
  // A valid cookie sent from another website is refused too.
  expect(await replay(`tmb_admin=${session.value}`, "https://evil.example")).toBe(200);
  // Control: the same request does work with the real session, so the checks above mean something.
  expect(await replay(`tmb_admin=${session.value}`)).toBe(404);
  await admin.context().close();
});

test("the session cookie is locked down and logging out revokes it", async ({ page, browser }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(ADMIN.email.toUpperCase());
  await page.getByLabel("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  const cookie = (await page.context().cookies()).find((c) => c.name === "tmb_admin")!;
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  const thief = await browser.newContext();
  await thief.addCookies([cookie]);
  const stolen = await thief.newPage();
  await stolen.goto("/admin");
  await expect(stolen).toHaveURL(/\/admin\/login$/);
  await thief.close();
});

test("password guessing is throttled", async ({ browser }) => {
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.9" } });
  const page = await context.newPage();
  await page.goto("/admin/login");
  const attempt = async (password: string) => {
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill(password);
    const answered = page.waitForResponse((r) => r.request().method() === "POST");
    await page.getByRole("button", { name: "Log in" }).click();
    await (await answered).finished();
    await expect(page.getByRole("button", { name: "Log in" })).toBeEnabled();
  };
  for (let i = 0; i < 8; i += 1) {
    await attempt(`wrong-${i}`);
    await expect(page.getByText("That email and password do not match.")).toBeVisible();
  }
  await attempt(ADMIN.password);
  await expect(page.getByText("Too many attempts.")).toBeVisible();
  await context.close();
});

test("security headers are set and no secret reaches the browser", async ({ browser }) => {
  const context = await browser.newContext({ storageState: ADMIN_STATE });
  const page = await context.newPage();
  const bodies: Promise<string>[] = [];
  page.on("response", (r) => {
    if (/javascript|html|x-component/.test(r.headers()["content-type"] ?? "")) bodies.push(r.text().catch(() => ""));
  });
  const response = await page.goto("/admin/products/new", { waitUntil: "networkidle" });
  const headers = response!.headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-powered-by"]).toBeUndefined();
  const all = (await Promise.all(bodies)).join("");
  expect(all.length).toBeGreaterThan(10_000);
  expect(all).not.toContain("test-secret");
  expect(all).not.toContain("scrypt$");
  await context.close();
});
