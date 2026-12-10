# PG Manager

Run a paying-guest accommodation from your phone: rooms and beds, tenants who join with a link, rent with receipts and WhatsApp reminders, and a daily meal count the cook opens without signing in.

**Live:** https://pg-manage-easy.vercel.app

## What it does

- **Several PGs per Google account.** The owner invites admins (a manager, a partner) and can hand over ownership. Each PG's data is seen only by its staff, and each tenant sees only their own stay.
- **Rooms by floor**, with who is in each bed and which beds are free.
- **Tenants** join with the PG's Join link (or are added by staff, with or without a Gmail), wait for a room, check in, move rooms, give notice and check out.
- **Meals:** breakfast, lunch and dinner counts with Veg and Non-Veg, per-PG cut-offs, skips and time away. The cook's **Kitchen link** shows counts only, with no names or money.
- **Money:** rent by joining date or a fixed day of the month, deposits, part payments, extra charges and discounts, numbered receipts to print or share, WhatsApp reminders, and the PG's UPI QR. Money goes straight from the tenant's UPI app to the owner: the app keeps the record, with no payment gateway.
- **Today and Reports:** what needs doing today, and how beds, meals and collections trend over 30 or 90 days.
- **Phone first**, installable from Chrome or Safari, with Day, Night and Follow-device themes.

## Stack

Next.js 16 (App Router, Cache Components) and React 19 on Vercel, Tailwind 4 with an in-repo shadcn-style kit on Radix, MongoDB Atlas (Mumbai) with transactions, Better Auth with Google sign-in, zod, Vitest and Playwright.

The design is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), the requirements and every decision in [docs/FEATURES.md](docs/FEATURES.md), and how it was built, step by step, in [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md).

## Running it locally

Needs Node 24 and a MongoDB with transactions (an Atlas cluster, or a local one-node replica set).

```
npm install
cp .env.example .env.local     # fill in MONGODB_URI, BETTER_AUTH_SECRET and the Google OAuth client
npm run db:setup               # indexes
npm run dev                    # http://localhost:3000
npm run seed                   # optional: a demo PG with 21 tenants, for the most recent local user
```

Google sign-in needs `http://localhost:3000/api/auth/callback/google` as an authorised redirect URI on the OAuth client.

## Checks

```
npm run lint
npm run typecheck
npm test                 # unit tests
npm run test:db          # database tests, each in a throwaway pg_mgmt_test_* database
npm run test:e2e         # Playwright on a production build, on a computer and a phone, with WCAG 2.1 AA checks
npm run test:smoke       # the live site, signed out
```

GitHub Actions runs all of these on every push (`.github/workflows/ci.yml`, with its own MongoDB), a smoke test after each production deployment, and a nightly encrypted backup with a trial restore.

## Deploying

Vercel deploys `main` to production and every other branch to a preview. The environment variables per environment are listed in [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md#environments-and-secrets).

## Backups

Each night's backup is kept 90 days as a GitHub Actions artifact (Actions → Nightly backup). To look at one, or put production back:

```
npm run restore -- pg_mgmt-<date>.pgbackup pg_mgmt_dev            # into an empty database
npm run restore -- pg_mgmt-<date>.pgbackup pg_mgmt --replace      # replace production (everyone signs in again)
```

It asks for `BACKUP_ENCRYPTION_KEY` if it isn't set.

## History

The first version (October 2025) was an Angular 20 and Spring Boot 3 app on Render. It's kept on the `legacy-angular-spring` branch. This rewrite (December 2026) keeps every one of its features: see the parity table in [docs/FEATURES.md](docs/FEATURES.md#parity-with-the-old-app).

## Licence

[MIT](LICENSE)
