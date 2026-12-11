import "dotenv/config";
import { Client } from "pg";

const FREE_PLAN_BYTES = 500 * 1024 * 1024;
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");

  const client = new Client({ connectionString });
  await client.connect();
  try {
    const tables = await client.query<{ name: string; total: string; rows: string }>(`
      SELECT c.relname AS name,
             pg_total_relation_size(c.oid) AS total,
             GREATEST(c.reltuples, 0)::bigint AS rows
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
      ORDER BY pg_total_relation_size(c.oid) DESC
    `);
    console.table(
      tables.rows.map((t) => ({
        table: t.name,
        size: mb(Number(t.total)),
        "rows (estimate)": Number(t.rows),
      })),
    );

    const database = await client.query<{ bytes: string }>(
      "SELECT pg_database_size(current_database()) AS bytes",
    );
    const bytes = Number(database.rows[0]?.bytes ?? 0);
    console.log(
      `Database: ${mb(bytes)} of ${mb(FREE_PLAN_BYTES)} (${((bytes / FREE_PLAN_BYTES) * 100).toFixed(1)}%)`,
    );
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
