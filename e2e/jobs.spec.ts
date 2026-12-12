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
  return { page, person };
}

const button = (page: Page, name: string) =>
  page.getByRole("main").getByRole("button", { name, exact: true });

const uploadCv = async (page: Page, name: string) => {
  await page.goto("/profile/edit");
  await page.getByTestId("upload-CV").setInputFiles({
    name,
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n%test\n"),
  });
  await expect(page.getByRole("link", { name })).toBeVisible();
};

const nextWeek = () => new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);

test("post a job, search, apply and change status", async ({ browser }) => {
  test.setTimeout(180_000);
  const owner = await member(browser);
  const applicant = await member(browser);
  const stranger = await member(browser);
  const unique = `Zebra${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const title = `${unique} Developer`;

  const companyName = `${owner.person.name} Pvt Ltd`;
  await owner.page.goto("/company/new");
  await owner.page.getByLabel(en.Company.name).fill(companyName);
  await owner.page.getByRole("button", { name: en.Company.create }).click();
  await expect(owner.page.getByRole("heading", { level: 1, name: companyName })).toBeVisible();
  const companyPath = new URL(owner.page.url()).pathname;

  await owner.page.goto(`${companyPath}/jobs/new`);
  await owner.page.getByLabel(en.Jobs.jobTitle).fill(title);
  await owner.page.getByLabel(en.Jobs.description).fill("Build services for Nepal.");
  await owner.page.getByLabel(en.Jobs.skills).fill("PostgreSQL, TypeScript");
  await owner.page.getByLabel(en.Jobs.salaryMin).fill("150,000");
  await owner.page.getByLabel(en.Jobs.salaryHidden).check();
  await owner.page.getByLabel(en.Jobs.deadline).fill(nextWeek());
  await expectNoSidewaysScroll(owner.page);
  await button(owner.page, en.Jobs.publish).click();
  await expect(owner.page).toHaveURL(new RegExp(`${companyPath}/jobs$`));

  // Search by a skill and by part of the title, signed out.
  const visitor = await (await browser.newContext()).newPage();
  const found = visitor.getByRole("link", { name: title });
  await visitor.goto(`/jobs?q=postgresql`);
  await expect(found.first()).toBeVisible();
  await visitor.goto(`/jobs?q=${unique.slice(0, -2)}`);
  await expect(found).toBeVisible();
  await expectNoSidewaysScroll(visitor);
  // A hidden salary is neither shown nor usable as a filter.
  await visitor.goto(`/jobs?q=${unique}&minSalary=1000`);
  await expect(visitor.getByText(en.Jobs.noResults)).toBeVisible();
  await visitor.goto(`/jobs?q=${unique}`);
  await expect(visitor.getByText("150,000")).toBeHidden();
  await found.click();
  await expect(visitor.getByRole("link", { name: en.Jobs.logInToApply })).toBeVisible();
  const jobPath = new URL(visitor.url()).pathname;

  await applicant.page.goto(jobPath);
  await expect(applicant.page.getByText(en.Jobs.needCv)).toBeVisible();
  await button(applicant.page, en.Jobs.save).click();
  await expect(button(applicant.page, en.Jobs.unsave)).toBeVisible();
  await applicant.page.goto("/jobs/saved");
  await expect(applicant.page.getByRole("link", { name: title })).toBeVisible();

  await uploadCv(applicant.page, "first.pdf");
  await applicant.page.goto(jobPath);
  await applicant.page.getByLabel(en.Jobs.coverLetter).fill("I would like to join.");
  await button(applicant.page, en.Jobs.apply).click();
  await expect(applicant.page.getByText("You applied. Status: Applied")).toBeVisible();
  await expectNoSidewaysScroll(applicant.page);

  // Replacing the CV afterwards must not take the sent one away from the employer.
  await uploadCv(applicant.page, "second.pdf");

  await owner.page.goto(`${companyPath}/jobs`);
  await owner.page.getByRole("link", { name: "Applicants (1)" }).click();
  await expect(owner.page.getByText("I would like to join.")).toBeVisible();
  const cvPath = (await owner.page.getByRole("link", { name: "first.pdf" }).getAttribute("href"))!;
  expect((await owner.page.request.get(cvPath)).status()).toBe(200);
  expect((await stranger.page.request.get(cvPath, { maxRedirects: 0 })).status()).toBe(404);
  const applicantsPath = new URL(owner.page.url()).pathname;
  await stranger.page.goto(applicantsPath);
  await expect(stranger.page.getByRole("heading", { name: en.NotFound.heading })).toBeVisible();

  await button(owner.page, en.Jobs.move.SHORTLISTED).click();
  await button(owner.page, en.Jobs.move.INTERVIEW).click();
  await expect(button(owner.page, en.Jobs.move.OFFERED)).toBeVisible();
  await expectNoSidewaysScroll(owner.page);

  await applicant.page.goto("/applications");
  await expect(applicant.page.getByText(en.Jobs.statuses.INTERVIEW)).toBeVisible();

  // A closed job leaves the search and takes no more applications.
  await owner.page.goto(`${companyPath}/jobs`);
  await button(owner.page, en.Jobs.close).click();
  await button(owner.page, en.Jobs.confirmClose).click();
  await expect(button(owner.page, en.Jobs.reopen)).toBeVisible();
  await visitor.goto(`/jobs?q=${unique}`);
  await expect(visitor.getByText(en.Jobs.noResults)).toBeVisible();
  await stranger.page.goto(jobPath);
  await expect(stranger.page.getByText(en.Jobs.closedNote)).toBeVisible();
});
