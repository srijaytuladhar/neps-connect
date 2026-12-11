import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import en from "../messages/en.json" with { type: "json" };
import {
  confirmEmail,
  emailedLink,
  expectNoSidewaysScroll,
  isolateRateLimits,
  logIn,
  newPerson,
  register,
  submitLogin,
} from "./support/helpers";

test.beforeEach(({ page }) => isolateRateLimits(page));

/** A card on the page, found by its heading. */
const section = (page: Page, title: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) });

test("sign up, build a profile and create a company page", async ({ page, request }) => {
  const person = newPerson();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await register(page, person);
  await confirmEmail(page, request, person);
  await logIn(page, person);
  await expectNoSidewaysScroll(page);

  // Basics, with the province narrowing the district list.
  await page.getByLabel(en.Profile.headline).fill("Software engineer in Kathmandu");
  await page.getByLabel(en.Profile.province).selectOption({ label: "Bagmati" });
  await page.getByLabel(en.Profile.district).selectOption({ label: "Kathmandu" });
  await page.getByLabel(en.Profile.phone).fill("9812345678");
  const basics = section(page, en.Profile.basics);
  await basics.getByRole("button", { name: en.Profile.save }).click();
  await expect(basics.getByText(en.Profile.saved)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(en.Profile.phone)).toHaveValue("+9779812345678");
  await expect(page.getByLabel(en.Profile.district).locator("option:checked")).toHaveText(
    "Kathmandu",
  );

  const experience = section(page, en.Profile.experience);
  await experience.getByRole("button", { name: en.Profile.addExperience }).click();
  await experience.getByLabel(en.Profile.jobTitle).fill("Developer");
  await experience.getByLabel(en.Profile.company).fill("Himal Tech");
  await experience.getByLabel(en.Profile.startMonth).fill("2022-03");
  await experience.getByRole("button", { name: en.Profile.save }).click();
  await expect(experience.getByText("Mar 2022 – Present")).toBeVisible();

  const education = section(page, en.Profile.education);
  await education.getByRole("button", { name: en.Profile.addEducation }).click();
  await education.getByLabel(en.Profile.school).fill("Tribhuvan University");
  await education.getByLabel(en.Profile.startYear).fill("2017");
  await education.getByLabel(en.Profile.endYear).fill("2021");
  await education.getByRole("button", { name: en.Profile.save }).click();
  await expect(education.getByText("2017 – 2021")).toBeVisible();

  await page.getByLabel(en.Profile.newSkill).fill("TypeScript");
  await page.getByRole("button", { name: en.Profile.addSkill, exact: true }).click();
  await expect(page.getByText("TypeScript")).toBeVisible();

  // Photo: stored as WebP and shown through the image optimiser.
  const photo = await sharp({
    create: { width: 800, height: 600, channels: 3, background: "#0a7" },
  })
    .png()
    .toBuffer();
  await page
    .getByTestId("upload-AVATAR")
    .setInputFiles({ name: "me.png", mimeType: "image/png", buffer: photo });
  await expect(page.getByRole("button", { name: en.Profile.removePhoto })).toBeVisible();
  const avatar = page.getByRole("main").getByRole("img", { name: person.name });
  await expect(avatar).toHaveJSProperty("complete", true);
  await expect.poll(() => avatar.evaluate((img: HTMLImageElement) => img.naturalWidth)).not.toBe(0);

  // A text file renamed to .pdf is refused; a real PDF is accepted.
  const cv = page.getByTestId("upload-CV");
  await cv.setInputFiles({
    name: "fake.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("just text"),
  });
  await expect(page.getByText(en.Errors.codes.invalid_file)).toBeVisible();
  await cv.setInputFiles({
    name: "my cv.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n%test\n"),
  });
  const cvLink = page.getByRole("link", { name: "my cv.pdf" });
  await expect(cvLink).toBeVisible();
  const cvPath = (await cvLink.getAttribute("href"))!;
  const download = await page.request.get(cvPath);
  expect(download.headers()["content-disposition"]).toContain("attachment");
  expect((await download.body()).toString()).toContain("%PDF-1.4");

  // The public profile shows the work, never the private details.
  const profilePath = (await page
    .getByRole("link", { name: en.Profile.viewPublic })
    .getAttribute("href"))!;
  await page.goto(profilePath);
  await expect(page.getByRole("heading", { level: 1, name: person.name })).toBeVisible();
  await expect(page.getByText("Kathmandu, Bagmati")).toBeVisible();
  await expect(page.getByText("Himal Tech")).toBeVisible();
  await expectNoSidewaysScroll(page);

  // Nobody else's browser: no cookies.
  const anonymous = await request.get(profilePath);
  const html = await anonymous.text();
  expect(html).toContain("Software engineer in Kathmandu");
  expect(html).not.toContain(person.email);
  expect(html).not.toContain("9812345678");
  expect(html).not.toContain(cvPath);
  expect((await request.get(cvPath, { maxRedirects: 0 })).status()).toBe(401);

  const ogImage = /property="og:image" content="([^"]+)"/.exec(html)?.[1];
  expect(ogImage).toBeTruthy();
  const og = await request.get(ogImage!.replaceAll("&amp;", "&"));
  expect(og.headers()["content-type"]).toBe("image/png");

  // Company page.
  const companyName = `${person.name} Pvt Ltd`;
  await page.goto("/company/new");
  await page.getByLabel(en.Company.name).fill(companyName);
  await page.getByLabel(en.Company.size).selectOption("S11_50");
  await page.getByLabel(en.Company.website).fill("example.com.np");
  await page.getByRole("button", { name: en.Company.create }).click();
  await expect(page.getByRole("heading", { level: 1, name: companyName })).toBeVisible();
  await expect(page.getByRole("link", { name: "https://example.com.np" })).toBeVisible();

  await page.getByRole("link", { name: en.Company.manage }).click();
  await page
    .getByTestId("upload-COMPANY_LOGO")
    .setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: photo });
  await expect(page.getByRole("main").getByRole("img", { name: companyName })).toBeVisible();
  await expect(page.getByText(en.Company.roles.OWNER)).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole("button", { name: en.Account.menu }).click();
  await page.getByRole("menuitem", { name: en.Account.logOut }).click();
  await expect(page.getByRole("banner").getByRole("link", { name: en.Account.join })).toBeVisible();

  // The whole journey, refused upload included, logs nothing to the console.
  expect(errors).toEqual([]);
});

test("forgotten password: one-time link, old password stops working", async ({ page, request }) => {
  const person = newPerson();
  await register(page, person);

  await page.goto("/forgot-password");
  await page.getByLabel(en.Auth.email).fill(person.email);
  await page.getByRole("button", { name: en.Auth.sendResetLink }).click();
  await expect(page.getByText(en.Auth.resetSent)).toBeVisible();

  const link = await emailedLink(request, person.email, "/reset-password");
  const changed = `${person.password}-new`;
  await page.goto(link);
  await page.getByLabel(en.Auth.newPassword).fill(changed);
  await page.getByRole("button", { name: en.Auth.changePassword }).click();
  await expect(page.getByText(en.Auth.passwordChanged)).toBeVisible();

  await page.goto(link);
  await page.getByLabel(en.Auth.newPassword).fill(`${changed}-again`);
  await page.getByRole("button", { name: en.Auth.changePassword }).click();
  await expect(page.getByText(en.Errors.codes.invalid_token)).toBeVisible();

  await submitLogin(page, person.email, person.password);
  await expect(page.getByText(en.Errors.codes.invalid_credentials)).toBeVisible();
  await logIn(page, { ...person, password: changed });
});

test("signed-out and unverified visitors are kept out", async ({ page, request }) => {
  await page.goto("/profile/edit");
  await expect(page).toHaveURL(/\/login\?next=%2Fprofile%2Fedit$/);

  const sign = await request.post("/api/uploads/sign", {
    data: { purpose: "CV", contentType: "application/pdf", size: 10 },
  });
  expect(sign.status()).toBe(401);

  const person = newPerson();
  await register(page, person);
  await logIn(page, person);
  await expect(page.getByRole("button", { name: en.Account.resend })).toBeVisible();
  await page.goto("/company/new");
  await expect(page.getByText(en.Company.verifyFirst)).toBeVisible();
});

test("one member cannot manage another's company or read their CV", async ({
  browser,
  page,
  request,
}) => {
  const owner = newPerson();
  await register(page, owner);
  await confirmEmail(page, request, owner);
  await logIn(page, owner);
  await page.getByTestId("upload-CV").setInputFiles({
    name: "owner.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n"),
  });
  const cvPath = (await page.getByRole("link", { name: "owner.pdf" }).getAttribute("href"))!;

  await page.goto("/company/new");
  await page.getByLabel(en.Company.name).fill(`${owner.name} Traders`);
  await page.getByRole("button", { name: en.Company.create }).click();
  await expect(page).toHaveURL(/\/company\/test-[a-z0-9-]+-traders$/);
  const companyPath = new URL(page.url()).pathname;

  const context = await browser.newContext();
  const other = await context.newPage();
  await isolateRateLimits(other);
  const stranger = newPerson();
  await register(other, stranger);
  await logIn(other, stranger);

  expect((await other.request.get(cvPath, { maxRedirects: 0 })).status()).toBe(404);
  expect((await other.goto(`${companyPath}/manage`))?.status()).toBe(404);
  await context.close();
});
