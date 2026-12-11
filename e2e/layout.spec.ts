import { expect, test } from "@playwright/test";
import en from "../messages/en.json" with { type: "json" };

test("home page renders without horizontal scrolling", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: en.Home.heading })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );

  expect(overflow).toBe(0);
  // Guards against a broken font variable falling back to the browser's serif.
  const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(font).toContain("system-ui");
  expect(errors).toEqual([]);
});

test("theme toggle switches and is remembered", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/dark/);

  await page.getByRole("button", { name: en.Nav.toggleTheme }).click();
  await expect(html).toHaveClass(/dark/);

  await page.reload();
  await expect(html).toHaveClass(/dark/);
});

test("navigation is available", async ({ page, isMobile }) => {
  await page.goto("/");

  if (isMobile) {
    await page.getByRole("button", { name: en.Nav.openMenu }).click();
    const menu = page.getByRole("dialog");
    await expect(menu.getByText(en.Nav.jobs)).toBeVisible();
    await menu.getByRole("button", { name: en.Nav.closeMenu }).click();
    await expect(menu).toBeHidden();
  } else {
    await expect(page.getByRole("navigation", { name: en.Nav.label })).toContainText(en.Nav.jobs);
  }
});

test("unknown pages show the translated 404", async ({ page }) => {
  const response = await page.goto("/no/such/page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: en.NotFound.heading })).toBeVisible();
});
