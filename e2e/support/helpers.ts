import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { randomBytes, randomInt } from "node:crypto";
import en from "../../messages/en.json" with { type: "json" };
import { MAIL_PORT } from "./env";

export function newPerson() {
  const tag = randomBytes(5).toString("hex");
  return {
    name: `Test ${tag}`,
    email: `test-${tag}@example.com`,
    password: `pw-${randomBytes(12).toString("hex")}`,
  };
}

export type Person = ReturnType<typeof newPerson>;

/** Each test is its own "visitor", so they do not share one sign-up rate limit. */
export async function isolateRateLimits(page: Page) {
  const octet = () => randomInt(1, 255);
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
}

/** The newest link of one kind emailed to an address. */
export async function emailedLink(request: APIRequestContext, to: string, path: string) {
  let link: string | undefined;
  await expect
    .poll(async () => {
      const mails = (await (
        await request.get(`http://localhost:${MAIL_PORT}/?to=${encodeURIComponent(to)}`)
      ).json()) as { text: string }[];
      link = mails
        .map((mail) => new RegExp(`${path}\\?token=[a-f0-9]{64}`).exec(mail.text)?.[0])
        .findLast(Boolean);
      return link;
    })
    .toBeTruthy();
  return link!;
}

export async function register(page: Page, person: Person) {
  await page.goto("/register");
  await page.getByLabel(en.Auth.name).fill(person.name);
  await page.getByLabel(en.Auth.email).fill(person.email);
  await page.getByLabel(en.Auth.password).fill(person.password);
  await page.getByRole("button", { name: en.Auth.createAccount }).click();
  await expect(page.getByText(en.Auth.checkEmailTitle)).toBeVisible();
}

export async function confirmEmail(page: Page, request: APIRequestContext, person: Person) {
  await page.goto(await emailedLink(request, person.email, "/verify-email"));
  await page.getByRole("button", { name: en.Auth.confirmEmail }).click();
  await expect(page.getByText(en.Auth.emailVerified)).toBeVisible();
}

export async function submitLogin(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel(en.Auth.email).fill(email);
  await page.getByLabel(en.Auth.password).fill(password);
  await page.getByRole("main").getByRole("button", { name: en.Auth.logIn }).click();
}

export async function logIn(page: Page, person: Person) {
  await submitLogin(page, person.email, person.password);
  await expect(page).toHaveURL(/\/profile\/edit$/);
}

export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
}
