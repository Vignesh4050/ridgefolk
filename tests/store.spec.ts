import { auth } from "../lib/auth";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { pool } from "../lib/db";
const origin = "http://localhost:3000";
const password = crypto.randomUUID();
const email = () => "hiker" + crypto.randomUUID().slice(0, 5) + "@example.com";
const shots = "docs/screens/";
async function shot(p: Page, name: string) {
  await p.locator("main h1").first().waitFor();
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map((img) => {
        img.loading = "eager";
        return img.decode().catch(() => {});
      }),
    );
  });
  await p.screenshot({ path: shots + name + ".png", animations: "disabled" });
}
async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    violations.map((v) => [
      v.id,
      v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
    ]),
  ).toEqual([]);
}
const signup = async (p: Page, role = "customer") => {
  const addr = email();
  if (role !== "customer")
    await auth().api.signUpEmail({
      body: { name: "Test Walker", email: addr, password },
    });
  const res =
    role === "customer"
      ? await p.request.post("/api/auth/sign-up/email", {
          headers: { origin },
          data: { name: "Test Walker", email: addr, password },
        })
      : await p.request.post("/api/auth/sign-in/email", {
          headers: { origin },
          data: { email: addr, password },
        });
  expect(res.ok(), await res.text()).toBeTruthy();
  if (role !== "customer")
    await pool.query(
      'insert into staff(user_id,role) select id,$1 from "user" where email=$2',
      [role, addr],
    );
  return addr;
};
test.beforeAll(() => {
  if (
    process.env.RIDGE_TEST !== "1" ||
    !process.env.DATABASE_URL?.includes("@127.0.0.1:54492/")
  )
    throw Error("Run against isolated local fixture only");
});
test.afterAll(() => pool.end());
test.beforeEach(({ page }) => {
  page.on("pageerror", (e) => console.log("Client error", e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
});
test("responsive home, carousel, keyboard search and filters", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.locator("main h1").first().waitFor();
  await shot(p, "home");
  await p.getByRole("button", { name: "Next collection" }).click();
  await expect(p.getByRole("heading", { level: 1 })).toContainText("Stay out");
  await p.getByRole("button", { name: "Search" }).click();
  await p.getByLabel("Search gear").fill("Tent");
  await p.keyboard.press("Enter");
  await p.waitForURL("**/shop?q=Tent");
  await expect(p.locator("article").first()).toBeVisible();
  await p.getByLabel("Category").selectOption({ label: "Tents" });
  await p.getByLabel("Sort by").selectOption({ label: "Price low to high" });
  await p.getByLabel("Max price").fill("7000");
  await p.getByLabel("In stock").check();
  await p.getByLabel("Brand").selectOption({ label: "Kora Field" });
  await expect(p.locator("article")).toHaveCount(1);

  await p.getByRole("link", { name: "Reset" }).click();
  await p.waitForURL("**/shop");
  await expect(p.locator("article")).toHaveCount(50);
  await shot(p, "catalogue");
});
test("mobile, tablet and WCAG checks", async ({ page: p }) => {
  await p.goto("/");
  await p.locator("main h1").first().waitFor();
  for (const width of [768, 390, 360]) {
    await p.setViewportSize({ width, height: 844 });
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width === 390) await shot(p, "mobile");
  }
  await p.getByLabel("Open navigation").click();
  await p.keyboard.press("Escape");
  await audit(p);
  for (const url of ["/shop", "/product/1", "/register"]) {
    await p.goto(url);
    await p.locator("main h1").first().waitFor();
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
    await audit(p);
  }
});
test("guest bag, registration, persistence, wishlist, checkout, history, cancellation, login", async ({
  page: p,
}) => {
  await p.goto("/product/1");
  await shot(p, "product");
  await p.getByRole("button", { name: "60 L" }).click();
  await p.getByLabel("Save Passage").click();
  await p.getByRole("button", { name: "Add to bag" }).click();
  await p.getByText("View bag").click();
  await p.getByLabel("Increase quantity").click();
  await expect(p.getByText(/Qty 2/)).toBeVisible();
  await p.getByLabel("Decrease quantity").click();
  await p.getByRole("link", { name: "Checkout" }).click();
  await p.getByText("Create an account").click();
  const addr = email();
  await p.getByLabel("Name", { exact: true }).fill("Demo Walker");
  await p.getByLabel("Email").fill(addr);
  await p.getByLabel("Password").fill(password);
  await p.getByRole("button", { name: "Create account" }).click();
  await p.waitForURL("**/checkout", { timeout: 8000 });
  await p.reload();
  await expect(p.getByText(/60 L/)).toBeVisible();
  for (const [k, v] of Object.entries({
    recipient: "Demo Walker",
    street: "14 Fiction Lane",
    city: "Panaji",
    state: "Goa",
    pin: "403001",
  }))
    await p.locator("input[name=" + k + "]").fill(v);
  await p.getByLabel("Save to my").check();
  await p.getByRole("combobox", { name: "Delivery" }).selectOption("express");
  await p.getByLabel("Coupon").fill("INVALID");
  await p.getByRole("button", { name: "Apply" }).click();
  await expect(p.getByText(/Coupon is invalid/)).toBeVisible();
  await p.getByLabel("Coupon").fill("TRAIL10");
  await p.getByRole("button", { name: "Apply" }).click();
  await shot(p, "checkout");
  await audit(p);
  await p.getByLabel("Payment simulator").selectOption("declined");
  await p.getByRole("button", { name: "Place demo order" }).click();
  await expect(p.getByText(/Payment declined/)).toBeVisible();
  await p.getByLabel("Payment simulator").selectOption("paid");
  await p.setViewportSize({ width: 390, height: 844 });
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await p.getByRole("button", { name: "Place demo order" }).click();
  await expect(p.getByText("Order confirmed")).toBeVisible();
  const id = p.url().split("/order/")[1].split("?")[0];
  const pdf = await p.request.get("/api/invoice?id=" + id);
  expect((await pdf.body()).toString("ascii", 0, 4)).toBe("%PDF");
  await p.getByLabel("Reason for request").fill("Change of plans");
  await p.getByRole("button", { name: "Request cancellation" }).click();
  await expect(p.getByText(/cancel requested/i)).toBeVisible();
  await p.goto("/orders");
  await expect(p.getByText("#" + id.slice(0, 8))).toBeVisible();
  await p.goto("/wishlist");
  await expect(p.locator("article")).toHaveCount(1);
  await p.getByLabel("Save Passage").click();
  await expect(p.locator("article")).toHaveCount(0);
  await p.goto("/account");
  await expect(p.getByText(/14 Fiction Lane/)).toBeVisible();
  await p.getByText("Sign out").click();
  await p.waitForURL(origin + "/");
  await p.goto("/account");
  await expect(p).toHaveURL(/signin/);
  await p.getByLabel("Email").fill(addr);
  await p.getByLabel("Password").fill(password);
  await p.getByRole("button", { name: "Sign in" }).click();
  await p.waitForURL("**/account");
  await expect(p.getByText(addr)).toBeVisible();
});
test("permissions, invalid input, origin enforcement, redacted reports", async ({
  page: p,
}) => {
  const r = p.request;
  expect((await r.get("/api/manage")).status()).toBe(401);
  await signup(p);
  for (const url of ["manage", "analytics", "export"])
    expect((await r.get("/api/" + url)).status()).toBe(403);
  expect(
    (
      await r.post("/api/cart", {
        headers: { origin: "https://example.invalid" },
        data: { id: 1, qty: 2 },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await r.post("/api/cart", {
        headers: { origin },
        data: { id: 1, qty: 1, price: 1 },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await r.post("/api/admin-product", { headers: { origin }, data: {} })
    ).status(),
  ).toBe(403);
  const {
    rows: [o],
  } = await pool.query("select id from orders limit 1");
  expect((await r.get("/api/invoice?id=" + o.id)).status()).toBe(404);
  await p.context().clearCookies();
  await signup(p, "recruiter");
  expect((await r.get("/api/manage")).status()).toBe(403);
  expect(
    (
      await r.post("/api/admin-order", { headers: { origin }, data: {} })
    ).status(),
  ).toBe(403);
  const csv = await r.get("/api/export");
  expect(csv.ok()).toBeTruthy();
  expect(await csv.text()).not.toMatch(/@|Fiction Lane/);
  await p.goto("/admin");
  await expect(p.getByText("Paid revenue", { exact: true })).toBeVisible();
  await shot(p, "insights");
  await audit(p);
  await p.getByLabel("To", { exact: true }).fill("2001-01-01");
  await p.getByText("Apply dates").click();
  await expect(p.getByText("No matching records.").first()).toBeVisible();
});
test("private operator maintains stock and catalogue", async ({ page: p }) => {
  await signup(p, "admin");
  await p.goto("/admin");
  await p.getByText("Products", { exact: true }).click();
  await p.getByText("New product", { exact: true }).click();
  const name = "Sample pack " + Date.now();
  await p.getByLabel("Product name").fill(name);
  await p.getByLabel("Description").fill("A sample weekend pack.");
  await p.getByRole("button", { name: "Asset 1", exact: true }).click();
  await p.getByLabel("Option", { exact: true }).fill("30 L");
  await p.getByLabel("Price (₹)").fill("700");
  await p.getByLabel("Stock", { exact: true }).fill("10");
  await p.getByText("Save product").click();
  await expect(p.getByRole("dialog")).toHaveCount(0);
  await p.getByLabel("Filter records").fill(name);
  await expect(p.getByText("Backpacks · 10 units")).toBeVisible();
  await p
    .locator(".listrow")
    .filter({ hasText: name })
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  await p.getByLabel("Archived").check();
  await p.getByLabel("Stock", { exact: true }).fill("8");
  await p.getByText("Save product").click();
  await expect(p.getByText("Archived · 8 units")).toBeVisible();
});
