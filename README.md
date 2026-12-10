# PG Manager

Run a paying-guest accommodation from your phone: rooms and beds, tenants who join with a link, rent with receipts and WhatsApp reminders, and a daily meal count the cook opens without signing in.

**Live:** https://pg-manage-easy.vercel.app

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/desktop-today-dark.png">
  <img src="docs/screenshots/desktop-today.png" alt="The Today page on a computer: beds filled, tonight's dinner count, dues, people waiting for a room, today's meals with Veg and Non-Veg counts, and who is leaving soon." width="100%">
</picture>

<table>
  <tr>
    <td><img src="docs/screenshots/phone-today.png" alt="Today on a phone" width="200"></td>
    <td><img src="docs/screenshots/phone-rooms.png" alt="Rooms by floor, with beds filled and who is in each room" width="200"></td>
    <td><img src="docs/screenshots/phone-tenants.png" alt="Tenants: current, waiting and past, with who has paid" width="200"></td>
    <td><img src="docs/screenshots/phone-money.png" alt="Money: what is owed, collected this month and overdue" width="200"></td>
  </tr>
  <tr>
    <td align="center">Today</td>
    <td align="center">Rooms by floor</td>
    <td align="center">Tenants</td>
    <td align="center">Money</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/phone-meals.png" alt="Meals: breakfast, lunch and dinner counts for today and tomorrow" width="200"></td>
    <td><img src="docs/screenshots/phone-kitchen.png" alt="The cook's Kitchen link: counts only, no names" width="200"></td>
    <td><img src="docs/screenshots/phone-tenant.png" alt="A tenant's own page: their room, rent owed, the PG's UPI QR and their receipts" width="200"></td>
    <td><img src="docs/screenshots/phone-today-dark.png" alt="Today in the Night theme" width="200"></td>
  </tr>
  <tr>
    <td align="center">Meals</td>
    <td align="center">The cook's Kitchen link</td>
    <td align="center">A tenant's own page</td>
    <td align="center">Night theme</td>
  </tr>
</table>

<img src="docs/screenshots/desktop-reports.png" alt="Reports over 90 days: average occupancy, meals a day, money collected in 12 months, and a chart of beds filled against beds available." width="100%">

The pictures show the demo PG (invented people) and are made by `npm run screenshots`.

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
npm run screenshots      # retakes the pictures above (needs MONGODB_URI)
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
