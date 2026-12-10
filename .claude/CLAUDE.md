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

The new app uses the existing Atlas cluster: `pg_mgmt` (production), `pg_mgmt_preview` and `pg_mgmt_dev`. Never commit the `.rtf` notes at the repo root (`mgmt notes.rtf` holds the old OAuth client secret) or the uncommitted `application.properties` (real credentials).

## Working agreement with the owner (2026-12-10)

- **Work on `main` only.** The old app is preserved on the branch `legacy-angular-spring`. Commit after every coherent set of changes, with all checks passing. Stage explicit paths: never `git add -A` or `git add .` (the credential files above are modified but must stay uncommitted).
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
  - The old apps (`pg-mgmt-frontend/`, `pg-mgmt-backend/`) are excluded from `tsconfig.json`, ESLint and Vitest until step 12.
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

Everything below describes the **old app**, which stays in the repo until build step 12.

## Overview

PG Manager: a management app for Paying Guest accommodations. It has two independently built and deployed apps:

- `pg-mgmt-backend/`: Spring Boot 3.5, Java 21, MongoDB, Gradle (has its own wrapper)
- `pg-mgmt-frontend/`: Angular 20 (NgModule-based, not standalone), Angular Material, Chart.js via ng2-charts

The repo root also contains leftover scaffolding: root `pom.xml`, `settings.gradle`, `buildSrc/`, `src/.../App.java`, and a `pom.xml` in each subproject. There is no root `gradlew`. Treat each subproject as standalone and run commands from inside it.

## Commands

Backend (run from `pg-mgmt-backend/`):
```
./gradlew bootRun                    # http://localhost:8080
./gradlew test
./gradlew test --tests 'com.harikiran.pgmgmt.service.TenantDueSchedulerTest'
./gradlew test --tests '*TenantDueSchedulerTest.someMethod'
./gradlew bootJar
```

Frontend (run from `pg-mgmt-frontend/`):
```
npm start                            # ng serve, http://localhost:4200
npm run build                        # production build -> dist/pg-mgmt-frontend/browser
npm test                             # Karma + Jasmine
npx ng test --include='src/app/core/services/tenant.service.spec.ts'
npm run format                       # Prettier (the only formatter/linter configured)
```

## Configuration

The committed `application.properties` resolves everything from environment variables that have no defaults: `SPRING_DATA_MONGODB_URI`, `SPRING_DATA_MONGODB_DATABASE`, `GOOGLE_OAUTH_CLIENT_ID`, `JWT_SECRET` (needs 32+ bytes for HS256), and `APP_CORS_ALLOWED_ORIGINS` (comma-separated). `application-actuator.yml` (pulled in through `spring.profiles.include=actuator`) also needs `ACTUATOR_USERNAME` and `ACTUATOR_PASSWORD`. If these aren't set, `bootRun` and the `@SpringBootTest` `contextLoads` test fail at startup. The READMEs mention `application.yml.example`, but that file does not exist.

The frontend reads `apiBaseUrl` and `googleClientId` from `src/environments/environment.ts`. Production builds swap in `environment.prod.ts`.

Deployment uses `render.yaml` (a Render Blueprint). The frontend deploys as a static site and the backend as a Docker image built from `pg-mgmt-backend/Dockerfile`. Both auto-deploy on every commit.

## Architecture

### Authentication flow (spans both apps)
1. The frontend gets a Google ID token from `@abacritt/angularx-social-login`.
2. The frontend POSTs it to `/auth/google` (tenant) or `/auth/admin/google` (admin). `AuthController` verifies the token against `google.oauth.client-id`, upserts a `Tenant` or `Admin` by email, and returns a JWT built by `JwtUtil`. The JWT's subject is the email and its `role` claim is `tenant` or `admin`.
   - Any Google account can currently become an admin: the registered-admin check in `AuthController` is commented out.
3. The frontend stores the token in localStorage under `authToken`/`user` (tenant) or `adminAuthToken`/`adminUser` (admin). `AuthTokenInterceptor` in `app.module.ts` attaches `Authorization: Bearer ...` to backend requests and prefers the admin token when both exist.
4. On the backend, `JwtAuthenticationFilter` validates the JWT and checks that the user still exists in the matching collection. It then sets the authority to `ROLE_<ROLE>`.
5. Authorization is method-level: `@PreAuthorize` on controllers, together with the `@tenantSecurity` bean (`security/TenantSecurity.java`), which lets tenants reach only their own records (by email or tenant id).

### Two security filter chains
- `config/ActuatorSecurityConfig`, `@Order(1)`: covers `/actuator/**` with HTTP Basic and an in-memory `ACTUATOR` user. `health`, `info`, and the liveness/readiness probes are public.
- `security/SecurityConfig`, `@Order(100)`: covers everything else. It is stateless JWT with CORS, `/auth/**` is public, and all other routes require authentication.

When adding endpoints, keep actuator paths out of the main chain. The main chain excludes them explicitly through its `securityMatcher`.

### Data model (MongoDB, Spring Data repositories)
Collections: `tenants`, `rooms`, `admins`, `allocation_stats`, `meal_stats`.

Room occupancy is stored on both sides: `Tenant.roomNo`, plus `Room.tenantIds` and `Room.allocatedCount`. `TenantController` keeps them in sync, mainly in `PATCH /api/tenants/{id}/room`, which checks capacity and removes the tenant from their previous room. Any code that changes room assignment must update both sides.

### Scheduled jobs
All jobs use `@EnableScheduling` and run in the `Asia/Kolkata` timezone:
- `AllocationStatsScheduler`: 04:00 daily occupancy snapshot
- `MealStatsScheduler`: 05:00, 11:00, and 18:00 meal snapshots (`mealNo` 1, 2, 3). Counts come from active tenants who have a room; Veg vs Non-Veg comes from `mealPreference`.
- `TenantDueScheduler`: 06:00. Sets `due=true` for tenants with `continuousStay` whose `renewalDate` is today or earlier.
- `HeartbeatScheduler`: logs every `app.heartbeat.interval-ms`, to keep the Render free tier awake.

Schedulers expose package-private methods (for example `processTenantsForDue(LocalDate)`) so tests can pass in a fixed date.

### Frontend structure
`app-routing.module.ts` lazy-loads two feature modules:
- `admin/`: home dashboard, rooms, tenants, setup, and report pages, guarded by `AdminAuthGuard`
- `user/`: tenant login and profile, guarded by `AuthGuard`

Shared services, guards, and the endpoint map (`core/config/api.config.ts`) live in `core/`. Material imports are centralized in `material.module.ts`.

The backend controllers group by URL prefix: `/api/tenants`, `/api/rooms`, `/api/admin/dashboard`, and `/auth`.
