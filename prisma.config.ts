import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations need a session connection, so the CLI uses DIRECT_URL.
// The app itself connects with DATABASE_URL (see src/lib/db.ts).
// `prisma generate` runs on install, possibly before .env exists.
const directUrl = process.env.DIRECT_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed/index.ts",
  },
  ...(directUrl ? { datasource: { url: directUrl } } : {}),
});
