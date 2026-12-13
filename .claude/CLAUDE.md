# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@../AGENTS.md

## Start here: the rewrite

The app is being rewritten as one Next.js app on Vercel (decided 2026-12-10). Read these before changing anything:

- [docs/BUILD_PLAN.md](../docs/BUILD_PLAN.md): the steps and their Progress table.
- [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md): the blueprint (data model §5, money §6, meals §7, permissions §8, flows §9, environments §12, open questions §15).
- [docs/FEATURES.md](../docs/FEATURES.md): the owner's requirements, the **parity table** (every feature of the old app must survive the rewrite), and the agreed decisions.
- [docs/IDEAS.md](../docs/IDEAS.md): candidate features, none agreed.

The parallel project `~/GitHub/Family Tree with AI` uses the same stack and is the reference for patterns: Better Auth, permissions, security headers, the theme script, Tag Manager, backups and tests. Read its code rather than guessing. Its design is not to be copied.

The new app uses the existing Atlas cluster: `pg_mgmt` (production), `pg_mgmt_preview` and `pg_mgmt_dev`. Never commit the `.rtf` notes at the repo root (`mgmt notes.rtf` holds the old OAuth client secret; `*.rtf` is git-ignored). The old app's local config with real credentials was copied to `~/Documents/pg-mgmt-old-app-local-config/` before step 12 removed its folders.

## Working agreement with the owner (2026-12-10)

- **Work on `main` only.** The old app is preserved on the branch `legacy-angular-spring`. Commit after every coherent set of changes, with all checks passing. Stage explicit paths: never `git add -A` or `git add .`, so nothing local (notes, `.env.local`, screenshots) slips in.
- **Get through the plan in as few stops as possible, without lowering quality.** Stop only when something needs the owner: an account, a secret, a dashboard setting, a design approval (step 2's look), or a question only they can answer. Batch those requests together.
- **Pushing:** the owner pushes to GitHub, unless they ask otherwise.
- When a step settles a design question, update ARCHITECTURE.md (the section and §15), FEATURES.md Decisions, this file and the BUILD_PLAN Progress table in the same commit.

## Commands (new app)

```
npm run dev                 # http://localhost:3000
npm run lint
npm run typecheck           # next typegen && tsc --noEmit
npm test                    # Vitest, unit tests (src/**/*.test.ts(x), test/**)
npx vitest run src/server/security-headers.test.ts    # one file
npm run build
npm run test:e2e            # Playwright on a production build (port 3100), desktop and phone projects
npm run test:e2e:focus      # only the specs in .e2e-focus (git-ignored; lines like `meals` or `meals:phone`); no rebuild if src/ is unchanged
npm run test:db             # database tests against Atlas (throwaway pg_mgmt_test_* databases)
npm run test:smoke          # the live site, signed out (SMOKE_URL to point elsewhere)
npm run seed                # the demo PG into pg_mgmt_dev (sign in locally first)
npm run screenshots         # the README pictures (docs/screenshots/), from the demo PG; or `screenshots` in .e2e-focus
npm run backup / restore    # see BUILD_PLAN step 11 notes
```

- **Sandbox:** commands that open ports or reach MongoDB are allowlisted as `exact_match` and must be run exactly as written, with no `cd`, pipes or extra flags: `npm run build`, `npm run test:e2e`, `npm run test:db`, `npm run db:ping`, `npm run db:setup`, `npm run seed`, `npm run dev`. Even `next build` opens a local port (Turbopack's CSS step).
- `eslint` is pinned to `^9`: `eslint-config-next`'s plugins don't declare ESLint 10 yet, and `^10` made npm override their peer ranges.

## New app: as built

- **Step 1 (2026-12-10):**
  - Next.js 16.5 (App Router, Cache Components, Partial Prefetching, Turbopack), React 19.3, Tailwind 4.
  - `next.config.ts` pins `turbopack.root` and `outputFileTracingRoot` to this folder, because a stray `pnpm-lock.yaml` in the owner's home folder confused root detection.
  - Security headers are in `src/server/security-headers.ts`. A new origin (scripts, images, connections) must be added there, with its unit test. Every e2e test fails on a CSP violation (`e2e/fixtures.ts`).
  - `/api/health` calls `connection()` so it runs per request. Under Cache Components a route without request-time data is prerendered at build time, and `export const dynamic` isn't allowed.
  - System fonts only: `next/font/google` is blocked on the owner's machine.

- **Step 2 (2026-12-10):**
  - **UI kit:** `src/components/ui/`, shadcn-style on `radix-ui`, written in the repo (the registry is blocked). Use these for everything new. `cn()` is in `src/lib/utils.ts`.
  - **Our own pieces:** `blocks.tsx` (`PageHeader`, `EmptyState`, `StatCard`, `Money`, `DateText`, `FoodMark`) and `field.tsx` (`Field` and `describedBy`).
  - **Native controls:** `NativeSelect` and `<Input type="date">` on purpose, so phones get their own pickers.
  - **Tokens:** CSS variables in `globals.css` for Day (`:root`) and Night (`.dark`). Any colour change must keep `src/app/tokens.test.ts` passing (WCAG AA).
  - **Theme:** `src/components/theme/` holds the inline script in `<head>` and `setThemeChoice`, `useTheme`, `ThemeMenu` and `ThemeSegmented`. The storage key is `pg-manager-theme`.
  - **Shell:** `src/components/shell/` (`AppShell`, `STAFF_NAV`, `PgSwitcher`, `AccountMenu`). Below `lg`: header plus bottom tab bar with More. From `lg`: sidebar.
  - **Touch:** controls get `pointer-coarse:` sizes (44 px). Fields use 16 px text on touch screens, so iPhones don't zoom.
  - **Menus:** give `DropdownMenuContent` an `aria-label` to name it. Otherwise Radix names it after its trigger.
  - **Domain helpers:** money is integer paise (`src/domain/money.ts`: `formatMoney` gives `₹1,25,000`, plus `parseRupees`). Dates are `YYYY-MM-DD` strings in IST (`src/domain/dates.ts`: `today()`, `addDays`, `formatDate` gives `10 Dec 2026`).
  - **Gallery:** `/dev/ui` and `/dev/app` (mock Today and Tenants pages) are public, use invented data and are `noindex`.

- **Steps 3–4 (code, 2026-12-10):**
  - **Database and auth:** `src/server/db.ts` (`lazyDatabase` and `getDatabase`), `auth-options.ts` (shared with the e2e fixture, so no `server-only`), `session.ts` (`getUser` and `requireUser`), `permissions.ts` (`requireRole(pgId, action)`, which returns `{ user, role, pg, db, pgId }`).
  - **Repositories:** `src/server/repositories/` (`collections.ts` has the document types, plus `pgs.ts`, `members.ts` and `indexes.ts`). Every function takes a `pgId`.
  - **Validation:** inputs are parsed with zod in `src/server/validation.ts`. Bound ids are untrusted: go through `toObjectId`, and catch `InvalidIdError`.
  - **Pages:** a PG page is `export default staffPage(async (ctx) => …, action)`. Every nav link must lead to a real page: a 404 prefetch made the router reload pages mid-action.
  - **Actions:** they return `FormState` (`{ error | saved | message }`) and call `pgChanged(pgId)` (`src/server/pg-changed.ts`, `revalidatePath`) after a change. **Never `refresh()`:** under Cache Components it made the action's response hang.
  - **Forms:** use `useActionForm(action, { resetOnSuccess })` (`src/components/ui/use-action-form.ts`) with `<form {...formProps}>` and `<SubmitButton pending={pending}>`. Plain `<form action>` lets React 19 wipe every field after the action, even on an error. `SubmitButton` stays disabled until hydration.
  - **Success after the form disappears** (for example, a transfer removes the Ownership section): show a toast from the action wrapper, before React swaps the page.
  - **Tests:** `hasDatabase` in `e2e/fixtures.ts` skips tests that need MongoDB. `signIn(page, name, { email })` makes a fresh user.
  - **E2E browser:** e2e uses Playwright's own Chromium (revision 1255, already in `~/Library/Caches/ms-playwright`), as CI does. The owner's managed Google Chrome crashed mid-test. Set `E2E_CHROME=1` to use Chrome anyway.
  - **E2E server log:** the test server's output is copied to `e2e-server.log` (git-ignored). Read it after a failure: the tool output cuts the middle of long runs.
  - **Building needs no environment variables** (the first Vercel deploy had none): Better Auth is created on first use (`getAuth()`), and `getUser()` reads the request headers before touching the database, so prerendering stops there.
  - **Domain:** `src/domain/` holds the pure logic for every later step. Ranges are half-open, money is paise, dates are `YYYY-MM-DD` in IST.

- **Gradients and installable app (owner requests, 2026-12-10):**
  - **Brand gradient:** tokens `--brand-from` and `--brand-to` (teal to ocean blue), with utilities `bg-brand` (primary buttons and the logo), `bg-brand-soft` (secondary buttons, the active nav item, icon chips), `bg-brand-wash` (the sidebar) and `text-brand` (gradient lettering). A soft glow sits in the body background. `tokens.test.ts` checks text against both gradient ends.
  - **Installable app:** `src/app/manifest.ts` (start URL `/dashboard`, standalone), `appleWebApp` in the root layout, and icons from `npm run icons` (`scripts/app-icons.mts`, sharp, which draws the building on the gradient). There's deliberately no service worker, so signed-in data is never stale offline.

- **Step 5 (2026-12-10):** `src/server/repositories/rooms.ts` (`addRooms`, `updateRoom`, `removeRoom`, `listRooms`, `sortRooms`) and `stays.ts` (`staysForPg`, `toStayFacts`). The Rooms page is `src/app/pg/[pgId]/rooms/` (a server page plus the client `RoomsBoard`). The e2e helper `createPgViaUi` is in `e2e/helpers.ts`.

- **Step 6 (2026-12-10):**
  - **Logic:** stay rules are in `src/domain/stay-ops.ts`. The repositories are `tenants.ts` (`listTenants` gives Current/Waiting/Past, plus `joinPg`, `tenanciesForEmail`) and `stays.ts` (`checkIn`, `moveStay`, `changeStayRent`, `setContinuousStay`, `checkOutStay`).
  - **Pages:** `/pg/<pg>/tenants` with its detail page `[tenantId]`, `/join/<token>` (public) and `/me/<pg>` (`requireTenantSelf`).
  - **Shared pieces:** `staffPage<P>(render(ctx, params))` passes the route's params. `SimpleHeader` heads the dashboard and the tenant's page. `FormState.id` returns a created record's id.

- **Step 7 (2026-12-10):**
  - **Code:** meals logic is in `src/domain/meals.ts`, with the repository `meals.ts`. Pages are `/pg/<pg>/meals`, `/k/<token>` and the planner on `/me/<pg>`. Cut-offs are set in Settings.
  - **Phones:** pages must fit a 390 px phone (`e2e/phone-fit.spec.ts`). Give grids holding long text `grid-cols-1` (or `minmax(0,1fr)` columns).
  - **Tests:** use `openPage()` for a second person in e2e, never `browser.newContext()`. While fixing, run focused specs, then the full suite once before committing.

- **Step 8 (2026-12-10):**
  - **Code:** money is in `src/server/repositories/money.ts`. Pages are `/pg/<pg>/money` (Dues, Payments) and `/receipts/<id>`, plus the money card on the tenant page and Rent on `/me`. Rent rules are set in Settings.
  - **Shared pieces:** dialogs and buttons are in `src/components/money/` (`RecordPaymentDialog` and `AddChargeDialog`, which take a fixed `tenantId` or a tenant picker, plus `VoidButton`, `PayWithUpi` and `LedgerList`).

- **Step 9 (2026-12-10):**
  - **Charts:** hand-made SVG in `src/components/charts/` (`LineChart`, `BarChart`, `ChartTable`, `useWidth`, `niceTicks`). No chart library. Series colours are `var(--chart-1..3)` (one series uses `var(--primary)`). A server page can't pass a `format` function to them, so wrap the chart in a small client component (`reports/money-axis.tsx`).
  - **Code:** report data is in `src/server/repositories/reports.ts`. Pages are `/pg/<pg>` (Today) and `/pg/<pg>/reports[/90]` (`[[...range]]`: a Next.js page file can't have extra exports).
  - **Phones:** give a chart's figure and wrapper `min-w-0` and `w-full`, or the page widens.

- **Step 10 (2026-12-10):**
  - **Landing:** `src/components/landing/` (`sections.tsx`, `content.ts` with title, description, FAQ and JSON-LD, plus `previews.tsx`, which draws the app's own components with invented data; keep them `aria-hidden` and `inert`).
  - **Search engines:** `src/server/site.ts` decides robots, the sitemap and `metadataBase`. Only `VERCEL_ENV=production` is indexable.
  - **Tag Manager:** `src/server/tag-manager.ts` and `google-tag-manager.tsx`, on `/` only, with its own CSP rule (`headerRules`). `GTM_ID` is read at build time; e2e clears it.
  - **Link preview:** `src/app/opengraph-image.png`, from `npm run icons`.
  - **E2E:** `overflowing(page)` (in `e2e/helpers.ts`) lists the elements wider than the phone.

- **Step 11 (2026-12-10):**
  - **Backups:** `src/server/backup/` and `scripts/backup.mts` / `restore.mts`, run nightly by `.github/workflows/backup.yml`. **Smoke test:** `smoke/` and `.github/workflows/smoke.yml`.
  - **Seed:** `test/seed.ts` (`seedDemoPg`) is the demo PG, reused by `npm run seed`.
  - **Accessibility:** `e2e/accessibility.spec.ts` (axe, WCAG 2.1 AA, both themes) covers every page. A new page goes into its list. A button's accessible name must contain its visible text, so add `sr-only` words rather than an `aria-label`. A full-page `EmptyState` takes `heading="h1"`.
  - **Speed Insights:** `<SpeedInsights />` in the root layout, only when `VERCEL` is set.

- **Rooms by floor (owner request, 2026-12-10):** the Rooms page is a panel per floor with floor buttons. Rooms are added with "Add a floor" or a floor's own "Add rooms" (e2e: `addRoomsViaUi` uses "Add a floor"). Sort floors with `compareFloors`, never plain string order.

- **Paid at check-in (owner request, 2026-12-10):** `checkInAction` records one payment for the ticked items (`firstRentDue` in `src/domain/rent.ts`). Optional fields say "(optional)" in their label. Don't use example numbers as placeholders, because they read as entered values.

- **Delete a tenant (owner request, 2026-12-10):** `deleteTenant` (one transaction over every collection with a `tenantId`) and `DeleteTenantButton` in `tenants/forms.tsx`. A new collection holding a `tenantId` must be added to `deleteTenant` and to its database test.

- **Phone checks (owner requests, 2026-12-13):**
  - **Tab bar:** `src/components/shell/nav.ts` (`splitNav`, `parsePhoneTabs`, `DEFAULT_PHONE_TABS`). Today is fixed first; each user's other three are in `userSettings` (`phoneTabsFor`, `savePhoneTabsAction`). The theme lives in `AccountMenu`, not the header or More.
  - **Food plans:** a change starts at the next meal still open (`foodPlanEffectiveFrom` gives `{ date, meal }`). Count meals with `foodPlanAt(tenant, date, meal)`; `foodPlanOn` is only the plan a day starts with. Show a pending change with `FoodPlanNow` (`nextFoodPlan`), and give edit forms `latestFoodPlan`, never today's plan, or saving the form undoes the change.
  - **WhatsApp:** use `WhatsAppIcon` (`src/components/ui/whatsapp-icon.tsx`, WhatsApp's logo) and `RemindButton` for dues reminders.
  - **Today's header:** `TodayActions` (`src/app/pg/[pgId]/today-actions.tsx`) reuses `AddTenantDialog` and `RecordPaymentDialog`. `PageHeader`'s `actionsClassName="max-sm:hidden"` hides its actions on phones when the page shows them elsewhere (Tenants: beside the tabs).
  - **UPI payment:** `PayWithUpi` shows phones a button per app with the app's own scheme (`upiAppLink`), on iPhones and Android alike (owner tested; Android intents opened the Play Store). `/dev/upi` tries every kind of link on a real phone; `UPI_APPS` in `src/domain/share.ts`, `isAppleMobile` in `src/lib/device.ts`. Plain `upi://` links failed on both. Logos (`src/components/money/upi-logos/`, `src/components/ui/whatsapp.png`) are the owner's files; never draw a brand's logo by hand. `UpiLogo` (`src/components/money/upi-logo.tsx`, named "UPI") stands in for the word UPI. An app's link limit goes in `UPI_APPS` (`limit`, read with `upiAppLimitBelow`). `openPage({ userAgent })` stands in for another phone in e2e.
  - **Links into a tab:** `useHash()` (for example `/tenants#waiting`).
  - **iPhone date and time fields:** `globals.css` removes Safari's native appearance so they take the page's size. Playwright has no iOS Safari: check these on a real iPhone.

- **README screenshots (owner request, 2026-12-10):** `e2e/screenshots.spec.ts` skips itself unless `E2E_SCREENSHOTS=1` or a focused run lists it. Retake them after a visible change to a pictured page.

The old Angular + Spring Boot app was removed in step 12 (2026-12-10). Its code is on the `legacy-angular-spring` branch.
