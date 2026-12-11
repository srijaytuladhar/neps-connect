import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { createCompanySchema } from "../company/schema";
import {
  educationSchema,
  experienceSchema,
  profileSchema,
  skillsSchema,
  usernameSchema,
} from "./schema";

const profile = { name: "Ram", headline: "", about: "", districtId: "", municipality: "" };
const experience = {
  title: "Engineer",
  companyName: "Acme",
  employmentType: "",
  startMonth: "2020-04",
  endMonth: "",
  description: "",
};

/** The browser parses first and the server parses the result again. */
function twice<S extends z.ZodType>(schema: S, input: unknown) {
  const once = schema.parse(input);
  expect(schema.parse(once)).toEqual(once);
  return once;
}

describe("profile", () => {
  it("normalises Nepali mobile numbers and stores blanks as null", () => {
    expect(twice(profileSchema, { ...profile, phone: "981-234 5678" })).toMatchObject({
      phone: "+9779812345678",
      headline: null,
    });
    expect(twice(profileSchema, { ...profile, phone: "" }).phone).toBeNull();
  });

  it("refuses numbers that are not Nepali mobiles", () => {
    for (const phone of ["01-4412345", "9612345678", "+919812345678", "98123456789"]) {
      expect(profileSchema.safeParse({ ...profile, phone }).success, phone).toBe(false);
    }
  });

  it("limits usernames to safe, unreserved names", () => {
    expect(usernameSchema.parse({ username: "Sita-Sharma" }).username).toBe("sita-sharma");
    for (const username of ["ab", "-sita", "sita_s", "admin", "a".repeat(31)]) {
      expect(usernameSchema.safeParse({ username }).success, username).toBe(false);
    }
  });
});

describe("experience and education", () => {
  it("allows a current job and keeps months in order", () => {
    expect(twice(experienceSchema, experience).endMonth).toBeNull();
    expect(experienceSchema.safeParse({ ...experience, endMonth: "2019-01" }).success).toBe(false);
    expect(experienceSchema.safeParse({ ...experience, startMonth: "2099-01" }).success).toBe(
      false,
    );
  });

  it("reads years from text and checks their order", () => {
    const parsed = twice(educationSchema, { school: "TU", startYear: "2015", endYear: "" });
    expect(parsed).toMatchObject({ startYear: 2015, endYear: null, degree: null });
    expect(
      educationSchema.safeParse({ school: "TU", startYear: "2020", endYear: "2018" }).success,
    ).toBe(false);
    expect(educationSchema.safeParse({ school: "TU", startYear: "1800" }).success).toBe(false);
  });

  it("removes repeated skills and caps the list", () => {
    expect(twice(skillsSchema, { skills: ["React", " react ", "SQL"] }).skills).toEqual([
      "react",
      "SQL",
    ]);
    const many = Array.from({ length: 51 }, (_, i) => `skill ${i}`);
    expect(skillsSchema.safeParse({ skills: many }).success).toBe(false);
  });
});

describe("company details", () => {
  const company = { name: "Acme", size: "", about: "" };

  it("adds https and refuses other kinds of link", () => {
    expect(twice(createCompanySchema, { ...company, website: "acme.com.np" }).website).toBe(
      "https://acme.com.np",
    );
    for (const website of ["javascript:alert(1)", "data:text/html,x", "ftp://acme.com"]) {
      expect(createCompanySchema.safeParse({ ...company, website }).success, website).toBe(false);
    }
  });
});
