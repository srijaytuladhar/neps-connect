import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const dir = join(process.cwd(), "prisma", "migrations");
const sql = readdirSync(dir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => readFileSync(join(dir, entry.name, "migration.sql"), "utf8"))
  .join("\n");

describe("migrations", () => {
  const tables = [...sql.matchAll(/CREATE TABLE "(\w+)"/g)].map((m) => m[1]);

  it("creates tables", () => {
    expect(tables.length).toBeGreaterThan(0);
  });

  // Without this, Supabase's Data API could read and write the table.
  it.each(tables)("enables row-level security on %s", (table) => {
    expect(sql).toContain(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY;`);
  });
});
