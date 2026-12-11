// Temporary: screenshots for a visual check. Deleted after the run.
import { test } from "@playwright/test";
import sharp from "sharp";
import en from "../messages/en.json" with { type: "json" };
import { confirmEmail, isolateRateLimits, logIn, newPerson, register } from "./support/helpers";

const OUT = "C:/Users/LOQ/AppData/Local/Temp/claude/s/590393530192/scratchpad/shots";

test("screens", async ({ page, request, isMobile }) => {
  test.skip(!isMobile, "phone width only");
  await isolateRateLimits(page);
  const person = { ...newPerson(), name: "Sita Sharma" };
  const shot = async (name: string) => {
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true, scale: "css" });
  };

  await page.goto("/");
  await shot("1-home");
  await page.goto("/register");
  await shot("2-register");

  await register(page, person);
  await confirmEmail(page, request, person);
  await logIn(page, person);
  await page.getByLabel(en.Profile.headline).fill("Software engineer building for Nepal");
  await page.getByLabel(en.Profile.province).selectOption({ label: "Bagmati" });
  await page.getByLabel(en.Profile.district).selectOption({ label: "Lalitpur" });
  await page.getByRole("button", { name: en.Profile.save }).click();
  await page.getByRole("status").getByText(en.Profile.saved).or(page.getByText(en.Profile.saved)).first().waitFor();
  await page.getByLabel(en.Profile.newSkill).fill("TypeScript");
  await page.getByRole("button", { name: en.Profile.addSkill, exact: true }).click();
  await page.getByRole("button", { name: `Remove TypeScript` }).waitFor();
  const photo = await sharp({ create: { width: 600, height: 600, channels: 3, background: "#0a7" } })
    .png()
    .toBuffer();
  await page
    .getByTestId("upload-COVER")
    .setInputFiles({ name: "c.png", mimeType: "image/png", buffer: photo });
  await page.getByRole("button", { name: en.Profile.removeCover }).waitFor();
  await shot("3-edit");

  const path = await page.getByRole("link", { name: en.Profile.viewPublic }).getAttribute("href");
  await page.goto(path!);
  await shot("4-profile");

  await page.goto("/company/new");
  await page.getByLabel(en.Company.name).fill("Himalayan Software Pvt Ltd");
  await page.getByRole("button", { name: en.Company.create }).click();
  await page.getByRole("link", { name: en.Company.manage }).click();
  await page.getByRole("heading", { name: en.Company.admins }).waitFor();
  await shot("5-manage");

  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/settings");
  await shot("6-settings-dark");
  await page.getByRole("button", { name: en.Account.menu }).click();
  await page.screenshot({ path: `${OUT}/7-menu-dark.png`, scale: "css" });
});
