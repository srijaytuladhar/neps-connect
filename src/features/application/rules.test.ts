import { describe, expect, it } from "vitest";
import { acceptsApplications, deadlineFromDate, toDateValue } from "../job/rules";
import { createJobSchema, parseSkills } from "../job/schema";
import { nextStatuses } from "./rules";

describe("pipeline", () => {
  it("moves one step forward or rejects", () => {
    expect(nextStatuses("APPLIED")).toEqual(["SHORTLISTED", "REJECTED"]);
    expect(nextStatuses("INTERVIEW")).toEqual(["OFFERED", "REJECTED"]);
  });
  it("stops at the final stages", () => {
    expect(nextStatuses("OFFERED")).toEqual([]);
    expect(nextStatuses("REJECTED")).toEqual([]);
  });
});

describe("deadlines", () => {
  const deadline = deadlineFromDate("2027-01-10");
  it("runs to the end of the day in Nepal", () => {
    expect(deadline.toISOString()).toBe("2027-01-10T18:14:59.000Z");
    expect(toDateValue(deadline)).toBe("2027-01-10");
  });
  it("refuses applications after it, even while the job is still marked open", () => {
    const job = { status: "OPEN" as const, deadline };
    expect(acceptsApplications(job, new Date("2027-01-10T18:00:00Z"))).toBe(true);
    expect(acceptsApplications(job, new Date("2027-01-10T18:15:00Z"))).toBe(false);
    expect(acceptsApplications({ ...job, status: "CLOSED" }, new Date(0))).toBe(false);
  });
});

describe("job input", () => {
  const job = {
    companyId: "c",
    title: "Developer",
    description: "Build things",
    employmentType: "FULL_TIME",
    workMode: "REMOTE",
    experienceLevel: "MID",
    salaryMin: "50,000",
    salaryMax: "80000",
    salaryHidden: false,
    deadline: "2027-01-10",
  };
  it("reads salaries, and survives being parsed twice", () => {
    const once = createJobSchema.parse(job);
    expect(once.salaryMin).toBe(50000);
    expect(createJobSchema.parse(once)).toEqual(once);
  });
  it("refuses a maximum below the minimum", () => {
    expect(createJobSchema.safeParse({ ...job, salaryMax: "1" }).success).toBe(false);
  });
  it("tidies skills", () => {
    expect(parseSkills(" Go, sql ,go,, ")).toEqual(["Go", "sql"]);
  });
});
