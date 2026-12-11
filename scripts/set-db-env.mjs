// Writes DATABASE_URL and DIRECT_URL into .env from the Supabase "Session pooler"
// string and the database password. The password is not echoed or sent anywhere.
//
//   npm run db:env
//   node scripts/set-db-env.mjs "<pooler string>"    (asks for the password only)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { pathToFileURL } from "node:url";

const POOLER =
  /^postgres(?:ql)?:\/\/(?<user>postgres\.[a-z0-9]+)(?::.*)?@(?<host>[a-z0-9-]+\.pooler\.supabase\.com):(?:5432|6543)\/postgres/;

export function buildDbUrls(poolerString, password) {
  const match = POOLER.exec(poolerString.trim().replace(/^"|"$/g, ""));
  if (!match) {
    throw new Error(
      "That is not a pooler string. In Supabase > Connect, copy the one under " +
        '"Session pooler" (its address ends in pooler.supabase.com).',
    );
  }
  if (!password) throw new Error("The password is empty.");

  const { user, host } = match.groups;
  const base = `postgresql://${user}:${encodeURIComponent(password)}@${host}`;
  return {
    DATABASE_URL: `${base}:6543/postgres?pgbouncer=true&uselibpqcompat=true&sslmode=require`,
    DIRECT_URL: `${base}:5432/postgres?sslmode=require`,
  };
}

/** Replaces the two lines, or appends them, and leaves everything else alone. */
export function applyToEnv(text, urls) {
  let result = text;
  for (const [key, value] of Object.entries(urls)) {
    const line = `${key}="${value}"`;
    const pattern = new RegExp(`^${key}=.*$`, "m");
    // A function, so "$" in the value is not treated as a replacement pattern.
    result = pattern.test(result)
      ? result.replace(pattern, () => line)
      : `${result.trimEnd()}\n${line}\n`;
  }
  return result;
}

async function main(envPath, poolerArg) {
  let muted = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted) process.stdout.write(chunk, encoding);
      done();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  const ask = (question, hidden = false) =>
    new Promise((resolve) => {
      rl.question(question, (answer) => {
        muted = false;
        if (hidden) process.stdout.write("\n");
        resolve(answer);
      });
      muted = hidden; // set after the question itself has been written
    });

  try {
    const pooler =
      poolerArg ?? (await ask("Paste the Session pooler string, then press Enter:\n> "));
    buildDbUrls(pooler, "check"); // fail before asking for the password
    const password = await ask("Database password (hidden), then press Enter:\n> ", true);
    const urls = buildDbUrls(pooler, password);

    const source = existsSync(envPath) ? envPath : ".env.example";
    writeFileSync(envPath, applyToEnv(readFileSync(source, "utf8"), urls));
    console.log(`Saved DATABASE_URL and DIRECT_URL to ${envPath}`);
  } finally {
    rl.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const poolerArg = args.find((arg) => /^postgres(ql)?:\/\//.test(arg));
  const envPath = args.find((arg) => arg !== poolerArg) ?? ".env";
  main(envPath, poolerArg).catch((error) => {
    console.error(`\n${error.message}`);
    process.exitCode = 1;
  });
}
