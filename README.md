# NepsConnect

A professional network for Nepal. Next.js (App Router), Prisma, Supabase PostgreSQL and Storage.

Build plan: [docs/PLAN.md](docs/PLAN.md). **Phases 1 to 4 of 8** are in place: accounts,
profiles, company pages, connections and jobs.

## Demo mode (the default)

The app currently runs as a demo with no server database: `npm run dev`, open
http://localhost:3000 and choose **Log in** next to Samir Shrestha. Everything is stored in
the browser's IndexedDB, and **Settings > Reset demo data** restores the sample data.
The other people and both companies are made up, and they answer messages and connection
requests automatically.

- On your phone or another computer on the same Wi-Fi, open the "Network" address that
  `npm run dev` prints. Each device keeps its own separate demo data.
- Code: `src/demo/`, plus the `*.demo.tsx` route files in `src/app/`.
- To offer another login, set `canLogin: true` on a user in `src/demo/seed.ts`.
- To run the Supabase app instead, set `NEXT_PUBLIC_DATA_SOURCE=supabase` in `.env` and
  restart (rebuild in production). Sections below describe that app.
- Not in the demo: registration and passwords, email, Nepali and Bikram Sambat dates,
  moderation and admin pages, and managing company admins.

## Requirements

Node 22+, Docker Desktop (for Mailpit), and a free Supabase account.

## 1. Create the Supabase project

1. Create a project for development. Save the database password.
2. Turn off the **Data API** (Project Settings). The app never uses it, and migrations also
   enable row-level security on every table.

Change the schema only through Prisma migrations, never in the dashboard.

## 2. Configure

```powershell
Copy-Item .env.example .env
```

Fill in `CRON_SECRET` and `AUTH_SECRET` (any long random strings). Then run `npm run db:env`,
which asks for the **Session pooler** string and the database password and writes
`DATABASE_URL` and `DIRECT_URL` for you.

### File uploads

Until this is done the app runs, and the upload buttons are disabled.

1. In Supabase, open **Storage** and create two buckets: `public-media` with **Public bucket**
   on, and `private-docs` with it off.
2. Open **Storage > S3 configuration**, enable the S3 connection and create an access key.
3. In `.env`, fill in `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
   and `NEXT_PUBLIC_STORAGE_PUBLIC_URL` (see `.env.example`). These keys reach every bucket:
   keep them on the server.
4. Restart the app (rebuild in production: these values are read at build time).

### Google sign-in (optional)

Create an OAuth client in the Google Cloud console with the redirect URI
`http://localhost:3000/api/auth/callback/google`, then set `AUTH_GOOGLE_ID` and
`AUTH_GOOGLE_SECRET`. The button appears once both are set.

### Email

Locally, messages go to Mailpit. In production, set `RESEND_API_KEY` and `EMAIL_FROM`.

## 3. Start

PowerShell 7, macOS or Linux:

```bash
docker compose up -d && npm i && npx prisma migrate dev && npm run seed && npm run dev
```

Windows PowerShell 5.1 has no `&&`; run the same five commands one at a time.

Open http://localhost:3000. Mailpit's inbox is at http://localhost:8025.

## Scripts

| Command                                 | What it does                                              |
| --------------------------------------- | --------------------------------------------------------- |
| `npm run dev` / `build` / `start`       | Next.js                                                   |
| `npm run lint` / `typecheck` / `format` | code checks                                               |
| `npm test`                              | Vitest unit tests                                         |
| `npm run test:e2e`                      | Playwright, against a temporary local stack               |
| `npm run db:migrate`                    | create and apply a migration (development)                |
| `npm run db:deploy`                     | apply migrations (production)                             |
| `npm run seed`                          | 7 provinces and 77 districts (demo data comes in Phase 8) |
| `npm run db:size`                       | table sizes against the 500 MB free limit                 |

### End-to-end tests

They need no accounts or Docker. `e2e/support` starts an in-memory Postgres (PGlite) and
stand-ins for mail and storage, builds the app into `.next-e2e`, and ignores your `.env`.
To run against a real test project instead, put its values in `.env.test` and apply the
migrations with `npm run db:deploy:test`.

Playwright needs a browser once: `npx playwright install chromium`.
To use an installed browser instead, set `PLAYWRIGHT_CHANNEL` to `msedge` or `chrome`.

## Writing migrations

- Every new table needs `ALTER TABLE "Name" ENABLE ROW LEVEL SECURITY;` in its migration.
  A unit test fails if one is missing.
- Use `npx prisma migrate dev --create-only` when SQL must be added by hand, then apply it.

## Security notes

- The Content-Security-Policy allows inline scripts, which Next.js needs unless every
  page renders dynamically with a nonce.
- Uploads go to a temporary private key; the server checks the real file type, re-encodes
  images (which strips location data) and only then moves them into place.
- `npm` overrides `effect` (used by the Prisma CLI) to a release without a known advisory.
