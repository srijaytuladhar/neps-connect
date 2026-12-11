import { describe, expect, it } from "vitest";
import { applyToEnv, buildDbUrls } from "../../scripts/set-db-env.mjs";

const pooler =
  "postgresql://postgres.abcd1234:[YOUR-PASSWORD]@aws-1-ap-south-1.pooler.supabase.com:5432/postgres";

describe("buildDbUrls", () => {
  it("derives both URLs and encodes the password", () => {
    const urls = buildDbUrls(pooler, "p@ss#w/rd?$1");
    const runtime = new URL(urls.DATABASE_URL);
    const direct = new URL(urls.DIRECT_URL);

    expect(runtime.port).toBe("6543");
    expect(direct.port).toBe("5432");
    expect(runtime.hostname).toBe("aws-1-ap-south-1.pooler.supabase.com");
    expect(runtime.username).toBe("postgres.abcd1234");
    expect(decodeURIComponent(runtime.password)).toBe("p@ss#w/rd?$1");
    expect(runtime.searchParams.get("pgbouncer")).toBe("true");
    expect(direct.searchParams.get("sslmode")).toBe("require");
  });

  it("refuses the IPv6-only direct address and an empty password", () => {
    const direct = "postgresql://postgres:x@db.abcd1234.supabase.co:5432/postgres";
    expect(() => buildDbUrls(direct, "x")).toThrow(/pooler/);
    expect(() => buildDbUrls(pooler, "")).toThrow(/empty/);
  });
});

describe("applyToEnv", () => {
  it("replaces only the two database lines", () => {
    const before = '# note\nDATABASE_URL="old"\nDIRECT_URL="old"\nCRON_SECRET="keep"\n';
    expect(applyToEnv(before, { DATABASE_URL: "a$&b", DIRECT_URL: "c" })).toBe(
      '# note\nDATABASE_URL="a$&b"\nDIRECT_URL="c"\nCRON_SECRET="keep"\n',
    );
  });
});
