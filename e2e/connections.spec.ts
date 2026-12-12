import { expect, test, type Browser, type Page } from "@playwright/test";
import en from "../messages/en.json" with { type: "json" };
import {
  confirmEmail,
  expectNoSidewaysScroll,
  isolateRateLimits,
  logIn,
  newPerson,
  register,
} from "./support/helpers";

/** A verified, signed-in member in a browser of their own. */
async function member(browser: Browser) {
  const page = await (await browser.newContext()).newPage();
  await isolateRateLimits(page);
  const person = newPerson();
  await register(page, person);
  await confirmEmail(page, page.request, person);
  await logIn(page, person);
  const profile = (await page
    .getByRole("link", { name: en.Profile.viewPublic })
    .getAttribute("href"))!;
  return { page, person, profile };
}

const button = (page: Page, name: string) =>
  page.getByRole("main").getByRole("button", { name, exact: true });

async function connect(from: Page, to: Awaited<ReturnType<typeof member>>) {
  await from.goto(to.profile);
  await button(from, en.Connections.connect).click();
  await expect(button(from, en.Connections.withdraw)).toBeVisible();
}

const notFound = (page: Page) => page.getByRole("heading", { name: en.NotFound.heading });

test("request, accept, mutual count, block and follow", async ({ browser }) => {
  test.setTimeout(180_000);
  const a = await member(browser);
  const b = await member(browser);
  const c = await member(browser);

  // A finds B by name and asks to connect from the search results.
  await a.page.goto("/network");
  await a.page.getByLabel(en.Connections.findPeople).fill(b.person.name);
  await button(a.page, en.Connections.searchButton).click();
  await expect(a.page.getByRole("link", { name: b.person.name })).toBeVisible();
  await button(a.page, en.Connections.connect).click();
  await expect(button(a.page, en.Connections.withdraw).first()).toBeVisible();
  await expectNoSidewaysScroll(a.page);
  await b.page.goto("/network");
  await expect(b.page.getByRole("link", { name: a.person.name })).toBeVisible();
  await button(b.page, en.Connections.accept).click();
  await expect(b.page.getByRole("heading", { name: "Connections (1)" })).toBeVisible();

  // C knows both, so A and B have one connection in common. B accepts from the profile.
  await connect(c.page, a);
  await connect(c.page, b);
  for (const page of [a.page, b.page]) {
    await page.goto(c.profile);
    await button(page, en.Connections.accept).click();
    await expect(button(page, en.Connections.remove)).toBeVisible();
  }
  await a.page.goto(b.profile);
  await expect(a.page.getByText("2 connections · 1 mutual connection")).toBeVisible();
  await expectNoSidewaysScroll(a.page);
  await a.page.goto("/network");
  await expect(a.page.getByText("1 mutual connection")).toHaveCount(2);
  await expectNoSidewaysScroll(a.page);

  // Blocking hides each from the other while signed in, but not from the public.
  await a.page.goto(b.profile);
  await button(a.page, en.Connections.block).click();
  await button(a.page, en.Connections.confirmBlock).click();
  await expect(notFound(a.page)).toBeVisible();
  await b.page.goto(a.profile);
  await expect(notFound(b.page)).toBeVisible();

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(a.profile);
  await expect(visitor.getByRole("heading", { level: 1, name: a.person.name })).toBeVisible();

  await a.page.goto("/network");
  await expect(a.page.getByRole("heading", { name: "Connections (1)" })).toBeVisible();
  await button(a.page, en.Connections.unblock).click();
  await expect(a.page.getByRole("heading", { name: en.Connections.blockedTitle })).toBeHidden();
  await b.page.goto(a.profile);
  await expect(button(b.page, en.Connections.connect)).toBeVisible();

  // Following a company.
  const companyName = `${a.person.name} Pvt Ltd`;
  await a.page.goto("/company/new");
  await a.page.getByLabel(en.Company.name).fill(companyName);
  await a.page.getByRole("button", { name: en.Company.create }).click();
  await expect(a.page.getByRole("heading", { level: 1, name: companyName })).toBeVisible();
  await b.page.goto(new URL(a.page.url()).pathname);
  await button(b.page, en.Connections.follow).click();
  await expect(b.page.getByText("1 follower")).toBeVisible();
  await expectNoSidewaysScroll(b.page);
  await button(b.page, en.Connections.unfollow).click();
  await expect(b.page.getByText("0 followers")).toBeVisible();
});
