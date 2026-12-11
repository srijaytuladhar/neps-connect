# NepsConnect: Phase 1 plan

Status: **approved**, including both recommendations in section 9. Phase 1 is built.
Full schema: [schema.draft.prisma](schema.draft.prisma).

## 1. Where the spec needs a change

| # | Problem | Plan |
|---|---------|------|
| 1 | Auth.js does not support its Credentials provider with database sessions. | Google goes through Auth.js. Email + password uses our own Server Action: check bcrypt, create a `Session` row, set the Auth.js session cookie. `auth()` then reads both the same way. No Credentials provider. |
| 2 | Vercel Hobby cron runs at most once a day, so the "unread after 15 min" email cannot work on it. | **Decision A** below. |
| 3 | Supabase's direct connection is IPv6-only on the free plan. | Set `DIRECT_URL` to the **session pooler** (shared pooler host, port 5432) if your network has no IPv6. `DATABASE_URL` stays on port 6543. |
| 4 | With presigned uploads the file skips our server, so sharp cannot compress it "before storing". Vercel also caps request bodies below the 5 MB CV limit. | Upload to a temporary private key, then a `finalizeUpload` action checks size and magic bytes, runs sharp, writes the WebP to its final key and deletes the temporary one. |
| 5 | Supabase exposes the `public` schema through its Data API. Tables made by Prisma have no row-level security. | Every migration enables RLS with no policies. Prisma's role is unaffected. Also turn the Data API off in the dashboard (not a schema change). |
| 6 | A single global presence channel holds only 100 members and shows everyone who is online. | One `presence-user-{id}` per user. Only connections and conversation partners may subscribe. |

## 2. Versions

"Latest" is not safe for three packages today, so they are pinned.

| Package | Pin | Why not latest |
|---|---|---|
| next / react | 16.5.x / 19.3.x | latest |
| prisma, @prisma/client, @prisma/adapter-pg | 7.10.1 | the `prisma` latest tag is `8.0.0-rc.42` |
| typescript | 6.0.x | typescript-eslint requires `<6.1.0` |
| eslint | 9.x | Next's lint plugins do not accept 10 |
| next-auth | 5.0.0-beta.32 | v5 is still a beta |
| tailwindcss, next-intl, zod | 4.x | latest |

Next 16 uses `proxy.ts` (not `middleware.ts`) and `eslint .` (no `next lint`).
Small additions to your stack: `nodemailer` (to send to Mailpit), an HTML sanitiser
for Tiptap output, and a Bikram Sambat date converter.

## 3. Folder structure

```
nepconnect/
  docker-compose.yml          Mailpit only
  prisma.config.ts            DIRECT_URL, schema and seed paths
  next.config.ts              security headers, image hosts, next-intl
  vercel.json                 cron schedules
  .env.example
  prisma/
    schema.prisma
    migrations/
    seed/                     index.ts, geo.ts, demo.ts
  scripts/db-size.ts
  messages/                   en.json, ne.json
  emails/                     React Email templates
  e2e/                        Playwright specs
  src/
    proxy.ts                  locale routing
    i18n/                     routing.ts, request.ts
    app/
      [locale]/
        layout.tsx
        (public)/             landing, profile, company, jobs
        (auth)/               login, register, reset
        (app)/                signed-in pages (layout checks the session)
        admin/                layout checks ADMIN
      api/                    route handlers
      sitemap.ts, robots.ts
    features/
      auth/ profile/ company/ connection/ job/ application/
      messaging/ post/ notification/ admin/
        actions.ts  queries.ts  schema.ts  rules.ts  components/  *.test.ts
    components/               ui/ (shadcn), layout/
    lib/
      db.ts  env.ts  action.ts  authz.ts  ratelimit.ts  cursor.ts
      auth/  realtime/  storage/  email/
      format/                 npr.ts, date.ts, phone.ts
      integrations/           sms.ts, payments.ts (interfaces only)
    generated/prisma/         gitignored
```

`rules.ts` holds pure business rules so Vitest can test them without a database.
`lib/action.ts` is one wrapper for every Server Action: Zod parse, session,
suspension check, rate limit, and a typed `{ ok: true, data } | { ok: false, error }`.

## 4. Routes

English URLs have no prefix; Nepali is under `/ne`.

| Access | Pages |
|---|---|
| Public | `/`, `/in/[username]` (+ OG image), `/company/[slug]`, `/jobs`, `/jobs/[slug]` |
| Auth | `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` |
| Signed in | `/feed`, `/posts/[id]`, `/network`, `/search`, `/messages`, `/messages/[id]`, `/notifications`, `/jobs/saved`, `/applications`, `/profile/edit`, `/settings` |
| Company admin | `/company/new`, `/company/[slug]/manage`, `/company/[slug]/jobs`, `.../jobs/new`, `.../jobs/[jobId]/edit`, `.../jobs/[jobId]/applicants` |
| Admin | `/admin`, `/admin/reports`, `/admin/users`, `/admin/companies` |

| Route handler | Purpose | Guard |
|---|---|---|
| `/api/auth/[...nextauth]` | Google OAuth, sign-out | Auth.js |
| `/api/pusher/auth` | private and presence channels | session + membership |
| `/api/uploads/sign` | presigned PUT | session, type, size, rate limit |
| `/api/files/cv/[documentId]` | redirect to a short-lived signed URL | owner, or admin of a company that received it |
| `/api/cron/close-jobs` | close past-deadline jobs | `CRON_SECRET` |
| `/api/cron/message-emails` | unread-message emails | `CRON_SECRET` |
| `/api/cron/cleanup` | old rate limits, tokens, sessions, uploads | `CRON_SECRET` |
| `/api/health` | database ping | public, no details |

## 5. Server Actions

| Feature | Actions |
|---|---|
| auth | `register`, `login`, `logout`, `signInWithGoogle`, `verifyEmail`, `resendVerification`, `requestPasswordReset`, `resetPassword` |
| profile | `updateProfile`, `updateUsername`, `finalizeUpload`, `removeImage`, `setCv`, `removeCv`, `saveExperience`, `deleteExperience`, `saveEducation`, `deleteEducation`, `setSkills`, `updatePreferences`, `deleteAccount` |
| company | `createCompany`, `updateCompany`, `addCompanyAdmin`, `removeCompanyAdmin` |
| connection | `sendRequest`, `acceptRequest`, `rejectRequest`, `withdrawRequest`, `removeConnection`, `blockUser`, `unblockUser`, `followCompany`, `unfollowCompany` |
| job | `createJob`, `updateJob`, `closeJob`, `reopenJob`, `saveJob`, `unsaveJob` |
| application | `applyToJob`, `changeApplicationStatus` |
| messaging | `startConversation`, `sendMessage`, `markConversationRead`, `loadMessages` |
| post | `createPost`, `deletePost`, `repost`, `setReaction`, `removeReaction`, `addComment`, `deleteComment`, `loadFeed`, `loadComments`, `reportContent` |
| notification | `loadNotifications`, `markRead`, `markAllRead` |
| admin | `resolveReport`, `hidePost`, `unhidePost`, `suspendUser`, `unsuspendUser`, `verifyCompany`, `unverifyCompany` |

The `load...` actions back TanStack Query infinite scroll and are authorised like the rest.
No action accepts the acting user's ID from the client.

## 6. Business rules (assumed; correct any that are wrong)

- Unverified email: can browse and edit their profile, but cannot post, connect, message or apply.
- Salary is NPR per month. Hidden salaries are left out of salary filtering, so a filter cannot reveal them.
- Pipeline: APPLIED → SHORTLISTED → INTERVIEW → OFFERED. REJECTED is allowed from any non-final stage. No moving backwards.
- A job past its deadline refuses applications at once, even before the cron closes it.
- Blocking removes the connection and hides each side from the other while signed in. Public pages are still visible when signed out.
- Suspending a user deletes their sessions and hides their content.
- Municipality is a free-text field; Province and District are dropdowns from seed data.
- Search uses the `simple` and `english` text configurations, plus trigram matching for names.

## 7. Phases

Each phase adds its own migration and ends with `lint`, `build`, Vitest, Playwright and a 375 px check.

| Phase | Tables added | Main Playwright flow |
|---|---|---|
| 1 Scaffold | pg_trgm, `RateLimit`, `Province`, `District` | layout loads at 375 px, theme toggle, health check |
| 2 Auth, profile, company | users, auth, files, profile, company | register → verify via Mailpit → edit profile → create company |
| 3 Connections | `Connection`, `Block`, `CompanyFollow` | request → accept → mutual count; block |
| 4 Jobs | jobs, saved, applications | post → search → apply → change status |
| 5 Messaging | conversations, messages | two browsers exchange messages |
| 6 Posts | posts, media, reactions, comments, `Report` | post → react → comment → repost |
| 7 Notifications, admin | `Notification` | notification arrives; admin hides a reported post |
| 8 Nepali, SEO, seed | none | switch language, BS dates |

One change to the order: **next-intl is set up in Phase 1** with `en.json`, so strings are
externalised from the start. Phase 8 adds the Nepali translation and BS toggle.

### Phase 1 deliverables

`git init`; Next.js scaffold in strict mode; Tailwind and shadcn/ui; ESLint and Prettier;
validated env loader; Prisma singleton and first migration; rate limiter with tests;
next-intl; base responsive layout with dark mode; security headers; Mailpit compose file;
`.env.example`; `db:size` script; Vitest and Playwright setup; README start.

## 8. Free-tier limits to know about

- **Storage (1 GB):** about 200 CVs at the 5 MB maximum.
- **Email:** Resend's free plan has a small daily cap and needs a verified domain. Reaction and comment emails could use it up, so only the first reaction on a post sends one.
- **Pusher:** the free plan caps concurrent connections at about 100. Typing indicators need "client events" enabled in the Pusher dashboard.

## 9. Decisions (both recommendations accepted)

- **A. Message-email scheduler.** Recommended: Vercel Cron for the daily jobs, and Supabase `pg_cron` + `pg_net` calling the same protected endpoint every 5 minutes (free). Alternatives: Vercel Pro, or accept a once-a-day digest.
- **B. Test database.** Recommended: a second free Supabase project for Playwright, so test runs never touch development data.

## 10. What you need to provide for Phase 1

A Supabase project. Copy `.env.example` to `.env` and fill in `DATABASE_URL` and
`DIRECT_URL` yourself (do not paste them into chat). Pusher, Google and Resend keys
are not needed until later phases.
