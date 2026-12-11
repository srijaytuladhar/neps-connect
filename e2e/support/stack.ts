// Playwright's web server: temporary Postgres, fake mail and storage, then a
// production build of the app. Nothing outside this machine is contacted.
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { APP_PORT, DB_PORT, MAIL_PORT, STORAGE_PORT, testEnvironment } from "./env";
import { startMail, startStorage } from "./fakes";

const env = { ...process.env, ...testEnvironment() } as NodeJS.ProcessEnv;

/** Asynchronous on purpose: the database server above runs in this process. */
function run(script: string, ...args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], { env, stdio: "inherit" });
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${script} ${args.join(" ")} failed`)),
    );
  });
}

async function main() {
  await startMail(MAIL_PORT);
  await startStorage(STORAGE_PORT);

  if (env.DATABASE_URL?.includes(`:${DB_PORT}/`)) {
    const db = await PGlite.create({ extensions: { pg_trgm } });
    await new PGLiteSocketServer({
      db,
      host: "127.0.0.1",
      port: DB_PORT,
      maxConnections: 20,
    }).start();
  }

  const prisma = "node_modules/prisma/build/index.js";
  await run(prisma, "migrate", "deploy");
  await run("node_modules/tsx/dist/cli.mjs", "prisma/seed/index.ts");

  // Building into another folder makes Next rewrite these two files; undo that.
  const kept = ["tsconfig.json", "next-env.d.ts"].map(
    (file) => [file, readFileSync(file)] as const,
  );
  const next = "node_modules/next/dist/bin/next";
  try {
    await run(next, "build");
  } finally {
    for (const [file, content] of kept) writeFileSync(file, content);
  }
  await run(next, "start", "--port", String(APP_PORT));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
