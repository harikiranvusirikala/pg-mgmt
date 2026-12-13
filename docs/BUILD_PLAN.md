# Build Plan

**Design:** [ARCHITECTURE.md](ARCHITECTURE.md) · **Requirements and decisions:** [FEATURES.md](FEATURES.md) · **Planned:** 2026-12-10

The new app is built in small steps. Each step ends with its tests passing, a check by the owner, and a deploy. Section numbers (§) and flow numbers (F) refer to ARCHITECTURE.md. The old app stays live on Render until step 12.

## Progress

| Step | What | Status |
|---|---|---|
| 0 | Prerequisites | In progress. Done 2026-12-10: sandbox allowlist and npm mirror; the existing Atlas cluster chosen (database `pg_mgmt`); the old notes (`.rtf`) copied outside the repo. Cluster region AWS Mumbai (`ap-south-1`), so functions run in `bom1`. Left: new database users, Vercel account |
| 1 | Project skeleton and auto-deploy | Built 2026-12-10 on `main` (lint, typecheck, 6 unit and 6 e2e tests pass). Waiting for the owner: push, Vercel project. See the step 1 notes |
| 2 | The look: design system, themes and app shell | Built 2026-12-10 on `main` (70 unit and 31 e2e tests pass). Waiting for the owner's approval of the look at `/dev/ui` and `/dev/app`. See the step 2 notes |
| 3 | Database and Google sign-in (F1) | Done 2026-12-10. Live at https://pg-manage-easy.vercel.app with real Google sign-in; database and e2e tests pass against Atlas |
| 4 | PGs, roles and admins (F2, F3, §8) | Done 2026-12-10 (unit 168, database 7, e2e 49 pass). See the step 3–4 notes |
| 5 | Rooms (F4) | Done 2026-12-10 (unit 175, database 11, e2e 53 pass). See the step 5 notes |
| 6 | Tenants: Join link, check-in, stays and the tenant's page (F5, F6, F7) | Done 2026-12-10 (unit 184, database 15, e2e 57 pass). See the step 6 notes |
| 7 | Meals and the Kitchen link (F8, §7) | Done 2026-12-10 (unit 185, database 17, e2e 60 pass). See the step 7 notes |
| 8 | Rent, payments and receipts (F9, §6) | Done 2026-12-10 (unit 188, database 21, e2e 62 pass). See the step 8 notes |
| 9 | Today page and reports (F10) | Done 2026-12-10 (unit 190, e2e 64 pass). See the step 9 notes |
| 10 | Landing page, search engines and Tag Manager | Done 2026-12-10 (unit 204, e2e 76 pass). Live once pushed: Tag Manager loads on production after the deploy (GTM_ID is set). See the step 10 notes |
| 11 | Backups, hardening and the final check (F12, §11) | Built 2026-12-10 (unit 210, database 24, e2e 80 pass). Waiting for the owner: backup user and secrets, Speed Insights, Dependabot, then the final check on the live site. See the step 11 notes |
| – | Rooms by floor (owner request, 2026-12-10) | Done 2026-12-10. See "Rooms by floor" after step 11 |
| – | Paid at check-in, and clearer rent and deposit fields (owner request, 2026-12-10) | Done 2026-12-10. See "Paid at check-in" after step 11 |
| – | Delete a tenant (owner request, 2026-12-10) | Done 2026-12-10. See "Delete a tenant" after step 11 |
| – | Screenshots in the README (owner request, 2026-12-10) | Done 2026-12-10. `npm run screenshots` (`e2e/screenshots.spec.ts`, the demo PG) writes `docs/screenshots/`. Taking them found long emails widening `/me` and the staff tenant page on phones: fixed, and `phone-fit` now covers `/me`, `/join` and the tenant page |
| – | Phone checks: Today's cards as links, a tab bar each user arranges, theme in the account menu, WhatsApp icon, food-plan changes shown, iPhone date fields (owner requests, 2026-12-13) | Done 2026-12-13. See FEATURES "Phone checks" |
| – | A food-plan change starts at the next meal still open, not the next breakfast (owner request, 2026-12-13) | Done 2026-12-13. `foodPlans` changes carry a `meal`; ARCHITECTURE §15 question 5 updated |
| – | Today's header: Add tenant and Record payment; Tenants on phones: Add tenant beside the tabs (owner requests, 2026-12-13) | Done 2026-12-13. `today-actions.tsx` |
| – | UPI payment on the tenant's page: centred QR; Android's app list, or app buttons on iPhones (owner reports, 2026-12-13) | Done 2026-12-13. `PayWithUpi`, `UPI_APPS`. Waiting for the owner to try each app button on an iPhone |
| – | Meals "Who eats": a search by name, room or phone instead of the full list (owner request, 2026-12-13) | Done 2026-12-13 |
| 12 | Cut-over: remove the old app, shut down Render | Code done 2026-12-10. Waiting for the owner: delete the Render services, the UptimeRobot monitor, the old OAuth client and the old database user. See the step 12 notes |

## How we work

- **Updated 2026-12-10 (owner):** all work goes on `main` (the old app is kept on the `legacy-angular-spring` branch), committed after every coherent set of changes with all checks passing. The plan is completed in as few stops as possible without lowering quality: work stops only for what needs the owner (accounts, secrets, dashboard settings, the step 2 design approval, questions only they can answer), batched together. The owner pushes to GitHub; Vercel deploys `main` to production.
- Each step's section below is expanded (and its open questions settled) before it's built, and its notes record deviations and bugs found.
- **Bugs the owner finds** get a test that reproduces them, checked to fail without the fix.
- **Design changes:** when a step settles a question, ARCHITECTURE.md (the section and §15), FEATURES.md Decisions, `.claude/CLAUDE.md` and the Progress table are updated in that step's commit.
- **Owner requests outside the plan** get a short section after the step they follow, and a Progress row marked `–`.
- **Library claims** in a step's plan are checked in the installed `node_modules` source before building, and any deviation is recorded in that step's notes.
- **Test data:** an invented PG on floor 5, rooms 501–512 with 4 beds each (the layout in the owner's notes), with invented tenants, stays, skips and payments covering:
  - a room move;
  - a rent change;
  - a partial payment;
  - a deposit refund;
  - a tenant who left and came back;
  - a tenant waiting for a room.

  `npm run seed` loads it into `pg_mgmt_dev`.

## Environments and secrets

| Where | Variables |
|---|---|
| `.env.local` (local, git-ignored) | Everything in `.env.example`; `MONGODB_DB=pg_mgmt_dev`, `BETTER_AUTH_URL=http://localhost:3000` |
| Vercel, Production | `MONGODB_URI`, `MONGODB_DB=pg_mgmt`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET` (own value), `BETTER_AUTH_URL=https://pg-manage-easy.vercel.app`, `OAUTH_PROXY_SECRET` (same as Preview), `GTM_ID` (from step 10) |
| Vercel, Preview | The same, but `MONGODB_DB=pg_mgmt_preview`, a different `BETTER_AUTH_SECRET`, no `BETTER_AUTH_URL` and no `GTM_ID` |
| GitHub Actions secrets | `MONGODB_BACKUP_URI` and `BACKUP_ENCRYPTION_KEY` (from step 11). CI needs no database secret: since 2026-12-10 it runs its own MongoDB 8 in the runner (`.github/workflows/ci.yml`), so the old `MONGODB_URI` secret and its Atlas user can be deleted |

Secrets are marked Sensitive in Vercel. Vercel variables reach only new deployments, so redeploy after changing them.

## How every step is tested

- **Unit (Vitest, `npm test`):** everything in `src/domain/` (dates, money, occupancy, meals, rent, ledger, roles), validation, proxy rules and security headers. The money and meal functions get the most cases: month ends, leap years, room moves on a period boundary, rent changes mid-period, voided payments.
- **Database (Vitest + Atlas, `npm run test:db`):** repositories, transactions, PG isolation (no query can read another PG's data), indexes. Each file gets a throwaway database.
- **End-to-end (Playwright, `npm run test:e2e`):** a production build with a seeded throwaway database, run on a **desktop** and a **phone** project. Signed-in tests use a fixture that creates users and sessions directly (Better Auth `testUtils`), so there's no test-login route in the app. Every test fails on a CSP violation.
- **CI:** lint, type-check, unit, database and e2e tests on every push.
- **Every step:** `npm run lint && npm run typecheck && npm test && npm run test:db && npm run test:e2e` pass, CI is green, and the "try this" list passes on the preview.

## Step 0: Prerequisites

- **Owner:**
  - **The existing Atlas M0 cluster** (`cluster0`), database `pg_mgmt` (owner's choice, 2026-12-10). Still to do:
    - Done: its region is AWS Mumbai (`ap-south-1`), so `vercel.json` uses `bom1`.
    - Create two new database users with generated passwords: one read/write for the app, one for CI tests. Don't reuse the old app's user, whose weak password is in the uncommitted `application.properties`.
    - Allow `0.0.0.0/0` in Network Access, because Vercel's IPs aren't fixed. The strong passwords are what protect the data.
  - A Vercel account (Hobby) connected to GitHub.
  - Done: npm registry access for the sandbox (the `.npmrc` mirror set-up from Family Tree), and the sandbox allowlist for the commands that need ports or MongoDB (`npm run build`, `npm run test:e2e`, `npm run test:db`, `npm run db:ping`, `npm run db:setup`, `npm run seed`).
  - Done: the `.rtf` notes are copied to `~/Documents/untitled folder`. The originals at the repo root are still untracked: delete them, or step 1 adds `*.rtf` to `.gitignore`. `mgmt notes.rtf` holds the old Google OAuth client secret; step 12 deletes that client.
- **Done when:** `npm run db:ping` reaches the cluster with the new app user (after step 1 adds the script).

## Step 1: Project skeleton and auto-deploy

Expanded 2026-12-10 for the owner's OK. It follows Family Tree's step 1, read from its files; versions are the ones the npm mirror served on 2026-12-10.

- **Owner:**
  - Before the push: nothing. The step needs no secrets.
  - After the branch is pushed: Vercel → Add New → Project → import `pg-mgmt`.
    - Project name `pg-manage-easy`, so production is `https://pg-manage-easy.vercel.app` (§15 question 1, settled 2026-12-10).
    - Root Directory: the repo root. Leave Framework as detected; `vercel.json` pins Next.js anyway.
    - No environment variables yet. Turn on "Automatically expose System Environment Variables" now (step 3 needs it).
  - Merge to `main` after checking the preview.
- **Build:**
  - **Clear the old Maven/Gradle scaffolding from the repo root.** Neither running app uses it (Render builds the old frontend with npm and the backend from its own folder), and its `src/main` and `src/test` would sit inside the new app's `src/`. Removed: root `pom.xml`, `settings.gradle`, `gradle.properties`, `gradlew.bat`, `buildSrc/`, `src/main/`, `src/test/`. `pg-mgmt-backend/` and `pg-mgmt-frontend/` stay until step 12 (asked below).
  - **Next.js 16.5** from `create-next-app` (TypeScript, App Router, Tailwind v4, ESLint, `src/`, Turbopack). `create-next-app` refuses a folder that has files, so it's generated in a scratch folder and copied in, as on Family Tree. React 19.3, TypeScript as `create-next-app` pins it (Family Tree uses `^5`; TypeScript 7 is left for later), `engines: node >=24`.
  - **The old apps are invisible to the new tooling:** `tsconfig.json`, ESLint's `globalIgnores` and Vitest's `include` leave out `pg-mgmt-frontend/**` and `pg-mgmt-backend/**`. Otherwise the type check would pick up the Angular code.
  - **`.npmrc`** copied from Family Tree (`omit-lockfile-registry-resolved=true`, `legacy-peer-deps=false`), so the lockfile has no mirror URLs and CI and Vercel install from the public registry.
  - **`.gitignore`:** the old Java entries are kept and Next.js's added (`.next/`, `.env*` with `!.env.example`, `.vercel`, Playwright output, `*.tsbuildinfo`), plus `*.rtf` (the owner's notes) and `.claude/worktrees/`.
  - **`vercel.json`:** `framework: "nextjs"`, `regions: ["bom1"]`.
  - **`next.config.ts`:** `poweredByHeader: false`, and `headers()` from `src/server/security-headers.ts`. That's Family Tree's file without Cloudinary: CSP `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri`/`form-action 'self'`, `img-src 'self' data: https://*.googleusercontent.com` (Google photos, step 3), `'unsafe-eval'` only in development; HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`. The Tag Manager rule comes in step 10.
  - **Pages:**
    - `/`: a plain placeholder ("PG Manager", one sentence, "coming soon"), using the system font stack (`next/font/google` is blocked locally);
    - `not-found.tsx` and `error.tsx`;
    - `GET /api/health` answering `{ "status": "ok" }` (no database until step 3; it's for the smoke test).

    The design comes in step 2.
  - **Scripts:** `dev`, `build`, `start`, `lint`, `typecheck` (`next typegen && tsc --noEmit`), `test` (Vitest), `test:e2e` (Playwright). `test:db`, `db:*` and `seed` arrive in step 3.
  - **Vitest** (jsdom, React Testing Library) for `src/**/*.test.ts(x)` and `test/**`.
  - **Playwright** against a production build on port 3100, with two projects: `desktop` (Desktop Chrome) and `phone` (iPhone 13 emulated in Chromium). Locally it uses the installed Chrome (Playwright's download is blocked); CI installs Chromium. An automatic fixture fails any test that sees a CSP violation.
  - **CI** (`.github/workflows/ci.yml`, Node 24): `npm ci`, lint, typecheck, unit tests, then e2e with the Playwright report uploaded on failure. No secrets until step 3 adds the database.
  - **`.env.example`** listing every variable in §13, with comments saying which step first needs each one.
  - **AGENTS.md** from `create-next-app` (Next.js's "read the bundled docs" rules), pulled into `.claude/CLAUDE.md` with `@../AGENTS.md` as on Family Tree.
  - **`.claude/CLAUDE.md`** gains the new app's commands, layout and invariants (§2), above the old-app notes.
  - **`README.md`** gets a short note at the top: the app is being rewritten, see `docs/`. The full README comes in step 12.
- **Tests:**
  - Unit:
    - `securityHeaders` and `contentSecurityPolicy`: every header present; no `'unsafe-eval'` outside development; `frame-ancestors 'none'`.
    - The landing page renders its heading.
    - The health route answers 200 with `ok`.
  - E2E, on desktop and phone:
    - `/` loads with the security headers and no CSP violations;
    - `/api/health` is 200;
    - an unknown path shows the not-found page with a 404.
  - `npm run build` passes, and CI is green on the branch.
- **Owner checks (on the preview, then production):**
  - The placeholder opens on a phone and a computer.
  - `https://<preview>/api/health` says `ok`.
  - securityheaders.com (or the browser's Network tab) shows the headers.
  - Vercel → the deployment → Functions shows region `bom1`.
- **Done when:** a push to `main` updates production at `https://pg-manage-easy.vercel.app`, and a branch push gets its own preview URL.
- **Not in this step:** design tokens, shadcn/ui and the theme (step 2); database, sign-in and `test:db` (step 3).
- **Step 1 notes (2026-12-10):**
  - `create-next-app` 16.5.1 picked `eslint ^10`, but its plugins still declare ESLint ≤9 and npm overrode their peer ranges with warnings. Pinned `^9`, as on Family Tree; the install is clean.
  - A stray `pnpm-lock.yaml` in the owner's home folder made Next.js guess the wrong root, so `next.config.ts` sets `turbopack.root` and `outputFileTracingRoot`.
  - `export const dynamic` isn't allowed with Cache Components. `/api/health` calls `connection()` to run per request.
  - The first `npm run test:e2e` hit "Operation not permitted" binding a port (the command wasn't the exact allowlisted text); run exactly as written, it passed.
  - The owner had already committed Family Tree's `package.json`, lockfile and `vercel.json` to `main` to prepare Vercel. They're replaced with this app's own, and `legacy-angular-spring` points at the last old-app commit (`c1a6937`).

## Step 2: The look: design system, themes and app shell

The owner approves the look here, before any feature screens are built.

- **Build:**
  - Design tokens as CSS variables: colour palette for Day and Night, type scale, radius, spacing, shadows. Checked for contrast (WCAG AA) in both themes.
  - The theme: Day, Night and Follow device (the default), stored in `localStorage`, set by an inline script before first paint, and a "Theme" menu.
  - The shadcn/ui components the app needs, restyled to the tokens: Button, Input, Select, Combobox, Date picker, Dialog, Sheet (drawer), Dropdown menu, Tabs, Table, Card, Badge, Avatar, Toast (sonner), Skeleton, Switch, Tooltip. Plus our own: `PageHeader`, `EmptyState`, `StatCard`, `Money` (₹, tabular figures), `DateText`.
  - The app shell: header with brand and (placeholder) PG switcher, account menu, theme menu; left sidebar from `lg`; bottom tab bar below `md`; `h-dvh` and safe-area padding; 44 px touch targets.
  - A `/dev/ui` gallery (dev builds only) showing every component in both themes, on phone and desktop widths, with a mock Today page and a mock tenant list using the test data's shapes.
- **Tests:** theme script (no flash, follows the device, remembers the choice), a unit test per building block where it has logic, and Playwright screenshots of `/dev/ui` in both themes on desktop and phone.
- **Owner checks:** the gallery on the preview, on a real phone, in Day and Night. Changes are made here, not after features are built.

- **Step 2 notes (2026-12-10):**
  - The shadcn registry (`ui.shadcn.com`) is blocked by the sandbox, so the components are written in the repo in shadcn's style on `radix-ui`, `class-variance-authority`, `tailwind-merge`, `lucide-react` and `sonner`. They live in `src/components/ui/` and are ours to change.
  - **Native `<select>` and `<input type="date">`** instead of custom pickers: phones open their own pickers, which are easier to use, and options can be disabled (a full room, `502 (4/4), full`).
  - **Breakpoints:** the bottom tab bar (Today, Tenants, Meals, Money, More) shows below `lg` (1024 px), so tablets in portrait get it too; the sidebar shows from `lg`. The theme button is in the header from `md`, and in More below it.
  - **Food marks** follow India's FSSAI symbols (green dot for Veg, brown triangle for Non-Veg); `FoodMark` has an accessible name.
  - **Contrast:** `src/app/tokens.test.ts` reads the tokens from `globals.css` and checks WCAG AA (4.5:1 for text, 3:1 for the focus ring and food marks) in both themes.
  - Radix names a menu after its trigger (`aria-labelledby`). `DropdownMenuContent` drops that when it's given an `aria-label`, so the PG switcher's menu is "Your PGs" rather than the PG's name.
  - **The gallery is public** (`/dev/ui` and `/dev/app`, invented data only, `noindex`): work goes straight to `main`, so production is where the owner reviews it. The mock app's links to real pages (`/dashboard`, `/pg/…`) arrive in steps 3–4.
  - e2e saves full-page screenshots of the gallery in both themes on desktop and phone to `test-results/screens/`, for review. They aren't compared with stored pictures, because fonts differ between macOS and CI.

## Step 3: Database and Google sign-in (F1)

- **Owner:** a new Google OAuth client with redirect URIs for `localhost:3000` and production; Vercel variables for Production and Preview; publish the OAuth app (Audience). Before merging:
  - suspend or delete the old Render backend service (§15 question 8);
  - drop the old collections in `pg_mgmt` (`admins`, `tenants`, `rooms`, `allocation_stats`, `meal_stats`);
  - then run `npm run db:setup` on `pg_mgmt_preview` and `pg_mgmt`.
- **Build:**
  - `src/server/db.ts` (shared client, lazy connection), `scripts/db-ping`, `db-setup` (indexes), `seed`.
  - Better Auth with Google only: `select_account`, unverified emails refused, 30-day sessions, the OAuth proxy for previews, and exact trusted origins.
  - `src/proxy.ts` (signed-out redirect to `/?returnTo=`), `safeReturnTo`, `requireUser`/`getUser`.
  - `/dashboard` placeholder with the account menu (Google photo or initials) and Sign out.
  - The e2e sign-in fixture.
  - The same patterns as Family Tree's step 4, read from its code and checked against the installed Better Auth version.
- **Tests:** `safeReturnTo`, `authUrls`, proxy decisions, TTL indexes, the e2e redirect and sign-out flows, and that a garbage cookie doesn't loop.
- **Owner checks:** a real Google sign-in locally and on production, and on step 4's preview through the proxy.

## Step 4: PGs, roles and admins (F2, F3, §8)

- **Build:**
  - `pgs`, `memberships` and `invites`; `MIN_ROLE` and `requireRole`; the "no access" page.
  - The test that every server action checks permissions.
  - Dashboard: "PGs I manage" and "Invites", plus "Create a PG" (a dialog: name, then optional address).
  - PG switcher in the header.
  - Settings → General (name, address, UPI ID and payee name), Admins (invite by Gmail, remove, leave), Ownership (transfer), Danger zone (delete PG, which needs the PG's name typed in).
  - An empty Today page with the "Get started" checklist.
- **Tests:** every cell of `MIN_ROLE`; members rules (the owner can't be removed; admins can't transfer ownership); database tests that every repository function is scoped to `pgId`; e2e create PG → invite → accept → transfer → delete, on desktop and phone.

- **Step 3–4 notes (2026-12-10):**
  - **Domain core first:** the pure logic for steps 5–9 (`src/domain/`: occupancy, meals, rent, ledger, roles, receipts, reports; 64 tests) was built while waiting for the database. Defaults for §15 questions 2–5 are recorded there for the owner's confirmation.
  - Tests that need MongoDB skip themselves without `MONGODB_URI` (`hasDatabase` in `e2e/fixtures.ts`). The e2e web server gets a placeholder URI, so public pages still build and run. CI runs `test:db` only when the `MONGODB_URI` secret exists.
  - Better Auth's route connects to MongoDB before anything else (ported from Family Tree's "Topology is closed" fix), so the sign-in button's e2e tests need the database too.
  - **Pages:** each PG page is `staffPage(render, action)` (`src/app/pg/[pgId]/staff-page.tsx`). It checks `requireRole` inside `<Suspense>` and draws the shell, with no layout-level checks.
  - **Emails are matched by `emailKey`:** lower case, and Gmail without dots or `+tag`.
  - **Delete PG** removes every document with its `pgId` in one transaction. A ported test (`test/server-checks.test.ts`) fails if an exported server action skips `requireUser`, `requireRole` or `requireTenantSelf`.

- **Found by running against Atlas (2026-12-10):**
  - MongoDB rejects `$exists: false` in a partial index, so rooms have an explicit `archived` flag.
  - React 19 wiped every form field after an action, even on an error. Fixed with `useActionForm`.
  - `refresh()` hung server actions. Replaced by `revalidatePath` (`pgChanged`).
  - Nav links to pages not built yet 404'd on prefetch and reloaded the page mid-action. They're now placeholder pages.
  - The owner's managed Chrome crashed under parallel e2e runs. e2e now uses Playwright's Chromium.
  - The first Vercel build failed with no environment variables. Better Auth is now lazy, and the headers are read before the database.

## Step 5: Rooms (F4)

- **Build:**
  - The Rooms page: floors as sections, a floor filter, and room cards shaded by how full they are (occupants come in step 6; until then, 0).
  - Add rooms: floor, a comma-separated list with a from–to helper, capacity, default rent. Room numbers use letters, digits and hyphens, and must be unique within the PG.
  - Edit a room's capacity, comments and default rent; capacity can't drop below its occupants.
  - Remove a room: refused while occupied; archived once it has history.
  - `occupancy.ts` (beds per room and date, from stays).
- **Tests:** room-number parsing and validation (the old app's rules), capacity rules, occupancy over dates, and e2e for adding, editing and removing rooms.

- **Step 5 notes (2026-12-10):**
  - **Room numbers:** `src/domain/rooms.ts` (`parseRoomNumbers`, `roomRange`, `compareRoomNos`) keeps the old Setup page's rules, adds a from–to helper, and sorts naturally (`501` before `1001`, `A-2` before `A-10`).
  - **Occupancy always comes from stays** (`peakOccupancy` from today on). Capacity can't drop below it, and an occupied room can't be removed. A room with history is archived (the `archived` flag), which frees its number; one never used is deleted.
  - **Room tiles** are shaded with the brand gradient in proportion to how full they are (the old app shaded by occupancy too), with a bed bar and the occupants' names.

## Step 6: Tenants: Join link, check-in, stays and the tenant's page (F5, F6, F7)

- **Build:**
  - The Join link (`/join/<token>`, shown as a link and a QR, with "Make a new link") and the join form (name, 10-digit phone, food plan).
  - Tenants list: Current / Waiting / Past, search by name or room, a table on computers and cards on phones.
  - Add tenant (no Gmail needed). Check in (room picker `501 (3/4)` with full rooms disabled, start date, rent, deposit). Move room, change rent, continuous stay and planned leaving date, check out (settlement waits for step 8's ledger), dismiss a waiting tenant.
  - The tenant's own page `/me/<pg>`: photo, name and email, room, stay dates, continuous stay switch, phone and food plan.
  - The dashboard's "Where I stay" section.
  - Occupancy now comes from stays, so the Rooms page shows who's in each bed.
- **Tests:** stay rules (no overlapping stays, room capacity on every date of a move, moves and rent changes ordered); tenant access by email (a changed email removes access); e2e join → check in → move → give notice → check out, and a tenant who can't see another tenant.

- **Step 6 notes (2026-12-10):**
  - **Link tokens are stored, not hashed**, so admins can show, copy or print the Join link again (the QR is drawn in the browser with `qrcode`). A new link still retires the old one.
  - **Check-in and moves** touch the room inside their transaction, so two check-ins for its last bed conflict and the retry sees it full. The deposit becomes a `charges` document.
  - **Join flow:** a signed-out visitor sees the PG's name and "Continue with Google". `SignInButton` takes a fixed `returnTo`, so they come back to the Join link. Staff are sent to the PG, and existing tenants to `/me/<pg>`.
  - **Tenants see only their own record** (`requireTenantSelf`, matched by `emailKey`). They can edit their phone, food plan and continuous stay, but not their name or email, which stay with the PG.
  - **Food-plan changes** apply from the first open breakfast (`foodPlanEffectiveFrom`), so past meal counts stay exact.
  - **Phones too:** the e2e caught that the phone cards didn't show "Leaving"; they now do.

## Step 7: Meals and the Kitchen link (F8, §7)

- **Settle first:** §15 question 5 (when a food-plan change takes effect; how far ahead skips can be set).
- **Build:**
  - Meal cut-offs in Settings.
  - `meals.ts` (who eats, counts, cut-off status).
  - The tenant's meal planner (today, tomorrow and the next days, tap to skip; Away from–to; Pause meals).
  - The Meals page (today and tomorrow counts; who's skipping, who's away, who has paused; mark for anyone).
  - The Kitchen link (`/k/<token>`, counts only, refreshes every minute, `noindex`, "Make a new link").
- **Tests:** meal counts across food plans, skips, absences (open-ended and dated), stays starting or ending that day, and cut-offs either side of midnight IST; e2e for a tenant skip changing the Kitchen page's count, a skip refused after the cut-off, and an old Kitchen link failing after a new one is made.

- **Step 7 notes (2026-12-10):**
  - **Meals:** the repository is `src/server/repositories/meals.ts` (`mealFacts` feeds `mealCounts`; `setSkip`, `addAbsence` with an optional end, `resumeMeals`). The counts card is `src/components/meals/meal-counts.tsx`, shared by the Meals page and the Kitchen page.
  - **Who can change what:** admins skip anyone's meal at any time. Tenants change their own only before the cut-off and within 60 days, and can remove only away dates that haven't begun.
  - **The Kitchen page** (`/k/<token>`) is public and `noindex`, shows counts only, and refreshes every minute while visible.
  - **Phones:** the e2e found Settings wider than a 390 px phone (an unsized CSS grid column grew to fit a long email), so taps landed in the wrong place.
    - Fixes: `grid-cols-1` on those grids, `overflow-x: clip` on the page, and `scroll-padding` for the sticky header and tab bar.
    - `e2e/phone-fit.spec.ts` checks every page against the phone's screen width.
  - **Tests:** `openPage()` (in `e2e/fixtures.ts`) opens other people on the same device as the test. `npm run test:e2e:focus` runs only the specs listed in `.e2e-focus` and skips the rebuild when `src/` is unchanged; it needs an `exact_match` allowlist entry.

## Step 8: Rent, payments and receipts (F9, §6)

- **Settle first:** §15 questions 2–4 (prorating and leaving mid-period, the receipt number format, a deposit paid in parts).
- **Build:**
  - Rent rules in Settings.
  - `rent.ts` and `ledger.ts`.
  - Money page: dues (who, how much, overdue since, Remind on WhatsApp), record payment, add charge or discount, void with a reason, and payment history (filter by month, method, tenant).
  - Receipts (a printable page, Share on WhatsApp).
  - The tenant's ledger on their page in the admin's view, and on `/me` (dues, history, receipts, the UPI QR and a "Pay with UPI app" link).
  - Check-out settlement (deposit refund or adjustment).
  - Next due date on the tenants list.
- **Tests:** rent periods in both modes across month ends, February and leap years, rent changes, mid-period check-in and check-out; the ledger with partial, voided and refund payments; receipt numbers unique under concurrent payments (database test); e2e for recording a payment → dues fall → receipt; and a tenant sees only their own.

- **Step 8 notes (2026-12-10):**
  - **Money:** `src/server/repositories/money.ts` (`moneyForTenant`, `duesForPg`, `recordPayment`, `addCharge`, `voidEntry`, `releaseDeposit`, `listPayments`, `paymentForReceipt`).
  - **Receipt numbers** come from `pgs.receiptCounter`, incremented in the payment's transaction. Five simultaneous payments get five consecutive numbers (database test).
  - **Sharing:** `src/domain/share.ts` builds `wa.me` reminder and receipt messages and `upi://pay` links (amount in rupees, `cu=INR`). Pay with UPI shows a QR code, plus a button that opens the UPI app on touch screens (`pointer-fine:hidden`).
  - **Receipts:** `/receipts/<id>` is for that PG's staff or the tenant it belongs to (matched by `emailKey`), and anyone else gets "no access". It has Print (print styles hide the buttons) and Share on WhatsApp.
  - **Check-out settlement:** after the leaving day, the tenant page offers Release deposit (a `depositRelease` charge), then Record refund (a payment `out`).
  - **Old-app parity:** the Tenants list's renewal date and due flag are now Next due and Dues (an amount).

## Step 9: Today page and reports (F10)

- **Settle first:** §15 question 6 (chart library).
- **Build:**
  - Today: stat cards (beds total, filled, vacant; today's meals), dues total and the overdue list, Waiting for a room, Leaving soon, and recent payments.
  - Reports:
    - Room Allocation Trend (allocated and vacant beds);
    - Meal Trend (total, Veg and Non-Veg per meal);
    - Collections per month;
    - ranges of 30 or 90 days, or 12 months.
  - Charts follow the theme and have readable tables for screen readers.
- **Tests:** the time-series functions on the test data (known totals), and e2e for Today and Reports on desktop and phone.

- **Step 9 notes (2026-12-10):**
  - **Charts:** hand-made SVG (§15 question 6). `src/components/charts/`: `LineChart` (legend for two or more series, labels at the line ends, an optional dashed reference line, crosshair tooltip), `BarChart` and `ChartTable`. `useWidth` measures the container, and `niceTicks` gives whole-number steps.
  - **Data:** `src/server/repositories/reports.ts` (`reportData`) feeds `allocationSeries`, `mealSeries` and `collectionsByMonth` from `src/domain/reports.ts`. Nothing is stored.
  - **Pages:** `/pg/<pg>/reports` (30 days) and `/reports/90`, in `reports/[[...range]]`. Today (`/pg/<pg>`) has a Get started checklist, stat tiles, the five oldest dues with Remind, today's meals, Leaving soon (31 days), Waiting for a room and Recent payments.
  - **Phones:** a chart's wrappers need `min-w-0` and `w-full`, or a grid sizes it to its own SVG and the page widens.

## Step 10: Landing page, search engines and Tag Manager

- **Owner:** create the Google Tag Manager container (and a GA4 property behind it) and set `GTM_ID` in Vercel Production only; optionally verify the site in Google Search Console.
- **Build:**
  - A public landing page: what the app does, screenshots from the test data in both themes, an FAQ, and Sign in with Google.
  - Metadata, Open Graph image, icons; `robots.txt` and `sitemap.xml` on production only.
  - Tag Manager on `/` only, skipped when the address has `returnTo`, with its CSP sources on `/` only.
- **Tests:** metadata and description length, robots per environment, that Tag Manager is absent on every other page and when `GTM_ID` is unset, and no CSP violations.

- **Step 10 notes (2026-12-10):**
  - **Landing page:** `src/app/page.tsx` (static) with `src/components/landing/`: `sections.tsx` (hero, how it works, spotlights, features, privacy, FAQ, get started), `content.ts` (title, description, FAQ, JSON-LD) and `previews.tsx`.
  - **Pictures of the app are drawn, not screenshots:** `previews.tsx` renders the app's own components with invented data (a phone showing Today, the Kitchen link, a WhatsApp reminder, a receipt). They follow the visitor's theme (so both themes come for free), can't go stale, and weigh nothing. Each is `aria-hidden` and `inert`, with a caption for screen readers.
  - **Link preview:** `src/app/opengraph-image.png` (1200 × 630, 65 KB) and its alt text, drawn by `npm run icons` (`scripts/app-icons.mts`).
  - **Search engines:** `src/server/site.ts` (`siteUrl`, `robotsFor`, `sitemapFor`), used by `robots.ts`, `sitemap.ts` and `metadataBase` in the root layout. Only production (`VERCEL_ENV=production`) may be indexed, and private paths are always disallowed.
  - **Tag Manager:** `src/server/tag-manager.ts` (`gtmId` accepts only `GTM-` plus capitals and digits), `src/components/landing/google-tag-manager.tsx`, and a second header rule for `/` in `security-headers.ts`. `GTM_ID` is read at build time: after changing it in Vercel, redeploy.

## Step 11: Backups, hardening and the final check (F12, §11)

- **Owner:** a read-only backup user, the GitHub secrets, and Dependabot alerts.
- **Build:**
  - The nightly encrypted backup with a trial restore, and `npm run restore` (ported from Family Tree).
  - The production smoke test, run on each production deployment.
  - A CSP and headers review; rate limits on the Join and Kitchen pages.
  - An accessibility pass (keyboard, labels, contrast) and a phone pass on a real device.
  - Performance: loading skeletons everywhere, and Speed Insights.
- **Final check (owner, on the live site):** every row of [FEATURES.md → Parity with the old app](FEATURES.md#parity-with-the-old-app), on a phone and a computer, with a second Google account as a tenant and the Kitchen link on another phone.

- **Step 11 notes (2026-12-10):**
  - **Backups:** `src/server/backup/` (`crypt.ts`: AES-256-GCM, file magic `PGB1`; `archive.ts`: Extended JSON lines, gzip, counts checked on restore), `scripts/backup.mts` (`npm run backup`, reads `MONGODB_BACKUP_URI` and `BACKUP_ENCRYPTION_KEY`, database `pg_mgmt` unless `BACKUP_DB`), `scripts/restore.mts` (`npm run restore -- <file> <database> [--replace]`, or `--check` for a throwaway database; asks for the key if it isn't set), and `.github/workflows/backup.yml` (02:47 IST nightly, trial restore, 90-day artifact). Unit and database tests prove an exact round trip with indexes.
  - **Restoring a backup:** download the artifact from GitHub Actions → Nightly backup, then `npm run restore -- pg_mgmt-….pgbackup pg_mgmt_dev` to look at it, or `… pg_mgmt --replace` to put production back (everyone signs in again).
  - **Smoke test:** `smoke/production.spec.ts` with `playwright.smoke.config.ts` (`npm run test:smoke`), run by `.github/workflows/smoke.yml` after each production deployment. It is signed out only: headers, the Tag Manager rule, sign-in under the CSP, redirects, the health check, robots and the link preview.
  - **Seed:** `test/seed.ts` builds the demo PG (floor 5, rooms 501–512, 21 tenants with a room move, a rent change, a partial payment, a deposit refund, someone who came back, two waiting, notice, skips, time away). `npm run seed` loads it into a `_dev` database for the most recent local user, or `SEED_OWNER_EMAIL`. It has its own database test.
  - **CSP and headers review:** no change needed. Only Google account photos come from another origin, plus Tag Manager on `/` in production. Speed Insights uses `/_vercel/speed-insights` on the same origin and is drawn only on Vercel builds.
  - **Rate limits:** decided against our own (ARCHITECTURE §11).
  - **Accessibility:** `e2e/accessibility.spec.ts` runs axe (WCAG 2.1 A and AA) on every page in both themes. It found and fixed: room buttons whose visible text wasn't in their name (WCAG 2.5.3), loading placeholders labelled without a role, and full-page messages (a link that doesn't work, no access, tenant not found) with no heading. The audit waits for theme transitions to finish, since mid-fade colours gave false contrast failures.
  - **Loading:** every page already had a skeleton inside `Suspense`.
  - **Bug found by the owner (2026-12-10):** the Join page's title sat to the right with the explanation squeezed beside the icon. `CardHeader` always had two columns (for a `CardAction`), so an icon took the first cell. It now has two columns only when it holds an action, and the Join title is the page's `h1`. `e2e/tenants.spec.ts` checks the heading is above the text and aligned with it; the check fails without the fix.

## Rooms by floor (owner request, 2026-12-10)

The owner asked for rooms to be created by floor and viewed by floor, as in the old app's Rooms page.

- **View:** each floor is its own panel (rooms, beds filled and free), and a row of floor buttons (All floors, Floor G, Floor 1…, each with its free beds) replaces the floor dropdown.
- **Create:** the page's button is "Add a floor", suggesting the next floor number and its first room (floor 2 → 201). Each floor's panel has "Add rooms", with the floor fixed and the range starting after its highest room. Helpers: `nextFloor` and `nextRoomNo` in `src/domain/rooms.ts`.
- **Floor order bug fixed:** floors sorted digits before letters, so G came after 5. `compareFloors` now orders basements (B2, B1), ground (G, Ground, 0), then 1, 2 … 10, then named floors.

## Paid at check-in (owner request, 2026-12-10)

The owner asked to mark the rent and deposit as paid while checking in, instead of recording a payment afterwards, and pointed out that the required rent and the optional deposit looked the same.

- **Paid now:** the check-in dialog has "First month's rent" and "Deposit" tick boxes (unticked by default), each showing its amount, plus "Paid by". Ticking records one payment with a receipt, dated the arrival day (or today, for an arrival booked ahead). The note reads "At check-in: first rent and deposit". The first rent is `firstRentDue` in `src/domain/rent.ts`: a full month, or prorated to the first due day on fixed-day rent. If the payment fails after the check-in, the check-in stands and the message says to record it on the Money page.
- **Fields:** "Deposit (₹, optional)" with "Leave empty if none", the app's usual way of marking optional fields. The greyed example amounts are gone: in the owner's screenshot they looked like entered values. Rent is filled in from the room's rent per bed when one is set.
- **Layout fix:** `Field` gained `content-start`, so in a row of fields with hints of different lengths, each label stays next to its input.

## Delete a tenant (owner request, 2026-12-10)

The owner asked for a way to delete a tenant. Before this, only someone who never stayed could be "dismissed" (hidden from the waiting list), and test entries with a stay couldn't be removed.

- **Delete replaces Dismiss** and works for every tenant: on their page ("Added by mistake, or a test entry?") and, for people waiting, on their row in the computer list.
- **The confirmation says what goes:** their stays (and the bed that becomes free), payments with the total and receipt numbers, and their rent, deposit, charges and meal skips. It also notes that someone who simply left should be checked out instead, so they keep their receipts.
- **`deleteTenant`** (`src/server/repositories/tenants.ts`) removes the tenant and their stays, meal skips, time away, charges and payments in one transaction, only within that PG. Totals are calculated from records, so beds, dues, meal counts and reports follow. Receipt numbers aren't reused. Old records with `dismissedAt` still stay off the lists.
- **Tests:** a database test proves that everything of theirs goes, nobody else's records are touched, and the receipt counter stays. E2E tests delete a checked-in tenant with a payment (dues, payments and the bed follow) and a waiting tenant from the list.

## Step 12: Cut-over: remove the old app, shut down Render

- **Owner:**
  - Delete both Render services and the UptimeRobot monitor.
  - Delete the old Google OAuth client and the old app's database user (whose password sits in the uncommitted `application.properties`). The cluster stays: it holds `pg_mgmt`.
  - Hand the app to the PG manager.
- **Build:**
  - Remove `pg-mgmt-backend/`, `pg-mgmt-frontend/`, `buildSrc/`, the root `src/main`, `pom.xml`, `settings.gradle`, `gradle.properties`, `gradlew.bat` and `render.yaml`.
  - A new README (what it is, screenshots, how to run your own copy).
  - `.claude/CLAUDE.md` drops the old-app notes.
- **Done when:** the repo holds only the new app, and production is the only deployment.

- **Step 12 notes (2026-12-10):**
  - **Removed:** `pg-mgmt-backend/`, `pg-mgmt-frontend/`, `render.yaml` and `assets/` (the old README's screenshots). The root Maven/Gradle scaffolding had already gone in step 1. The old app's code is on the `legacy-angular-spring` branch.
  - **Kept safe:** the old backend's uncommitted config files with real credentials (`application.properties`, `application-actuator.yml`, `prometheus.yml`) were copied to `~/Documents/pg-mgmt-old-app-local-config/` first. They're only needed until the old database user is deleted.
  - **Tooling:** the old folders' exclusions are gone from `tsconfig.json`, ESLint and Vitest, and `.gitignore` keeps only the editor entries from the old app's section.
  - **README** rewritten for the new app; `.claude/CLAUDE.md` drops the old-app notes.
  - **Done early:** the owner had been checking the live site and reporting gaps (rooms by floor, the Join page, paying at check-in, deleting tenants), so the code part didn't wait for the formal parity check. That check still decides when the app is handed to the PG manager.
