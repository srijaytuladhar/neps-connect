import { describe, expect, it } from "vitest";
import { districtSlug, provinces } from "./geo";

const districts = provinces.flatMap((p) => p.districts);

describe("geography seed", () => {
  it("has 7 provinces and 77 districts", () => {
    expect(provinces.map((p) => p.code)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(provinces.map((p) => p.districts.length)).toEqual([14, 8, 13, 11, 12, 10, 9]);
    expect(districts).toHaveLength(77);
  });

  it("has unique slugs and names", () => {
    expect(new Set(districts.map(([en]) => districtSlug(en))).size).toBe(77);
    expect(new Set(districts.map(([, ne]) => ne)).size).toBe(77);
  });

  it("writes Nepali names in Devanagari", () => {
    for (const name of [...provinces.map((p) => p.nameNe), ...districts.map(([, ne]) => ne)]) {
      expect(name).toMatch(/^[ऀ-ॿ ]+$/);
    }
  });
});
