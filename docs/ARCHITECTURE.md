# PG Manager — Architecture

**Status:** built and live (steps 1–12, 2026-12-10). It replaced the Angular + Spring Boot app, which is kept on the `legacy-angular-spring` branch · **Requirements:** [FEATURES.md](FEATURES.md) · **Build plan:** [BUILD_PLAN.md](BUILD_PLAN.md) · **Later ideas:** [IDEAS.md](IDEAS.md) · **Last updated:** 2026-12-10

A web app for running paying-guest (PG) accommodation. A PG's owner and admins manage rooms, tenants, rent and meals. Tenants check their stay, skip meals and see their dues. The cook opens a link that shows today's meal count. One Google account can run several PGs, and each PG is private to its own staff and tenants.

```mermaid
flowchart LR
    subgraph Browser
      A[Owner / Admin]
      T[Tenant]
      K[Cook: Kitchen link, no sign-in]
    end
    subgraph Vercel["Vercel (Hobby, bom1 Mumbai)"]
      N[Next.js app<br/>pages + server actions]
    end
    G[Google sign-in]
    M[(MongoDB Atlas M0<br/>AWS Mumbai, pg_mgmt)]
    GH[GitHub Actions<br/>CI, nightly backup, smoke test]
    A & T --> N
    K --> N
    N <--> G
    N <--> M
    GH --> M
    GH --> N
```

---

## 1. Goals and constraints

| Goal | How the architecture meets it |
|---|---|
| Free to run | Free tiers only: Vercel Hobby (personal use), MongoDB Atlas M0, Google OAuth, GitHub Actions. No SMS, email or payment gateway. |
| Deploys itself | Vercel builds every push: `main` goes to production, other branches get preview URLs with their own database. |
| No servers, no wake-up pings | One Next.js app runs as functions on demand. Nothing sleeps for 15 minutes the way Render's free tier does, so UptimeRobot isn't needed. |
| Nothing depends on a timer | Meal counts, occupancy and dues are calculated from stored facts whenever they're read ([§6](#6-money-rent-charges-payments-and-dues), [§7](#7-meals-and-the-kitchen-count)). There are no scheduled jobs that can miss a run. |
| Several PGs per account | Each PG is like a Family Tree group: an Owner, Admins and Tenants. Every query carries `pgId` ([§8](#8-permissions)). |
| Keep every current feature | [FEATURES.md → Parity with the old app](FEATURES.md#parity-with-the-old-app) maps each one. |
| Polished on phones first | Most use will be on phones (the manager at the desk, tenants in their rooms). Layouts are designed for 360 px first, then widened ([§10](#10-ui-and-look)). |
| Private | Google sign-in. Tenants see only their own data. The Kitchen link shows counts only. Tag Manager runs on the public landing page only. |

## 2. Key design decisions

1. **One Next.js app is both UI and API.** There is no separate backend to host or keep warm.
2. **Store facts and calculate totals.** The database holds stays, skipped meals, charges and payments. Today's meal count, who owes what, and the history charts are pure functions of those facts (`src/domain/`), unit-tested and recalculated on every read. Correcting a past record fixes every total that depends on it.
3. **Room occupancy is stored once.** The old app kept `Tenant.roomNo` and `Room.tenantIds`/`allocatedCount` in step by hand. Now a room's occupants are the stays whose room spans that date, and nothing else records it.
4. **Calendar dates are strings.** Any date a person picks (a joining date, a meal date, a payment date) is stored as `"YYYY-MM-DD"` in the PG's time zone (`Asia/Kolkata`). Only moments in time (`createdAt`) are `Date`s. This removes the time-zone conversions the old schedulers needed.
5. **Money is whole paise in integers.** `₹4,500` is stored as `450000`, so totals never pick up floating-point errors, and it's shown with Indian digit grouping (`en-IN`).
6. **Permissions are checked on the server on every request.** The role is read from the database each time and never kept in the session ([§8](#8-permissions)).
7. **Nothing is hard-deleted that money or history depends on.** Payments and charges are voided with a reason, rooms with history are archived, and ended stays are kept.

## 3. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Language and framework | TypeScript, Next.js 16 (App Router, server components, server actions), React 19 | Same as Family Tree, so its patterns and code carry over |
| UI | Tailwind CSS v4 + shadcn/ui-style components written in `src/components/ui/` on `radix-ui` (the shadcn registry is blocked locally) + `lucide-react` icons + `sonner` toasts | This is a forms-and-tables app. shadcn gives accessible dialogs, menus, selects, date pickers, sheets (drawers), tabs and toasts, which is cheaper than building them by hand as Family Tree did |
| Charts | Hand-made SVG (`src/components/charts/`) | Two small components cover every chart, with no library to load; decided in step 9 ([§15](#15-open-questions)) |
| Sign-in | Better Auth, Google only; OAuth proxy plugin for previews | Proven in Family Tree, and phone OTP can be added later with its phone-number plugin |
| Database | MongoDB Atlas M0 (the existing cluster, AWS Mumbai `ap-south-1`), official `mongodb` driver, transactions | Free, and already set up |
| Validation | zod, shared by forms and server actions | |
| UPI QR | `qrcode` (renders an SVG on the server) | Free; money goes straight to the owner's UPI ID |
| Hosting and CI | Vercel Hobby (functions in `bom1`, Mumbai, next to the cluster), GitHub Actions | |
| Tests | Vitest (unit, and database tests against Atlas), Playwright (end-to-end against a production build; desktop and phone projects) | |
| Backups | GitHub Actions, nightly: Extended JSON, gzip, AES-256-GCM, trial-restored (ported from Family Tree) | |
| Monitoring | Vercel logs and Speed Insights, the production smoke test, `/api/health` | Replaces Actuator + Prometheus/Grafana, which expect a long-running server to poll |

## 4. Code layout

Planned. Folder names here are the ones the code uses.

```
src/
  app/
    page.tsx                         landing page (static, public; Tag Manager when GTM_ID is set)
    robots.ts, sitemap.ts            search engines on production only
    dashboard/                       signed-in home: PGs I manage, where I stay, invites, Create a PG
    pg/[pgId]/                       a PG's staff pages (Owner, Admin)
      page.tsx                       Today: beds (total, filled, vacant), today's meals, dues, waiting for a room, leaving soon
      rooms/                         rooms by floor (floor filter, shaded by how full), occupants, add rooms, capacity and comments, archive
      tenants/                       current, waiting and past tenants, search by name or room; [tenantId]/ profile, stay, room moves, ledger, meals
      meals/                         today/tomorrow counts, who's skipping, mark skips, Kitchen link
      money/                         dues, record payment, add charge, payment history, receipts
      reports/                       allocation, meal and collection charts
      settings/                      general (name, address, UPI), rent rules, meal cut-offs, Join link, admins, ownership, danger zone
    me/[pgId]/                       a tenant's own pages: stay, meals (skip, away, pause), dues and receipts, Pay with UPI
    join/[token]/                    a PG's Join link: sign in, confirm details, wait for a room
    k/[token]/                       the Kitchen link (public, no sign-in, no index)
    receipts/[paymentId]/            printable receipt (staff, or the tenant it belongs to)
    api/auth/[...all]/               Better Auth
    api/health/                      liveness for the smoke test
  components/
    ui/                              shadcn/ui components and our own building blocks
    ...                              feature components, named by page
  domain/                            pure logic, no I/O, heavily unit-tested
    dates.ts                         "YYYY-MM-DD" helpers in the PG's zone
    money.ts                         paise, formatting
    occupancy.ts                     beds filled per room and date, from stays
    meals.ts                         who eats which meal, counts by food plan, cut-offs
    rent.ts                          rent periods and due dates from a stay and the PG's rent rules
    ledger.ts                        charges + payments -> balance, dues, overdue since
    roles.ts                         MIN_ROLE table (§8)
  server/
    db.ts                            shared MongoDB client
    auth.ts, auth-options.ts         Better Auth
    permissions.ts                   requireUser, requireRole, requireTenantSelf
    security-headers.ts, site.ts, tag-manager.ts
    repositories/                    one file per collection; every function takes pgId
  proxy.ts                           signed-out redirect (Next.js 16 middleware)
test/, e2e/, scripts/                fixtures and seed, Playwright, db:setup / seed / backup / restore
```

## 5. Data model

All collections except Better Auth's and `userSettings` carry `pgId`, and every repository function requires it.

| Collection | Fields (main ones) | Notes |
|---|---|---|
| `users`, `sessions`, `accounts`, `verifications` | Better Auth's | TTL indexes on `expiresAt` |
| `pgs` | `name`, `address?`, `timeZone` (`Asia/Kolkata`), `rentRules` {`mode`: `fixedDay` \| `joiningDate`, `dueDay` 1–28, `graceDays`}, `mealCutoffs` {breakfast, lunch, dinner: {`dayOffset`, `time`}}, `upi` {`id`, `payeeName`}?, `joinToken?`, `kitchenToken?`, `receiptCounter`, `createdAt`, `deletedAt?` | Two links, each replaceable: the tenants' Join link and the cook's Kitchen link |
| `memberships` | `pgId`, `userId`, `role`: `owner` \| `admin` | Staff only. Unique (`pgId`, `userId`); exactly one owner per PG |
| `invites` | `pgId`, `email` (normalised), `role`: `admin`, `invitedBy`, `expiresAt` | An admin invite, matched to the email at sign-in |
| `rooms` | `pgId`, `roomNo` (letters, digits, hyphens), `floor`, `capacity` (beds, at least 1), `defaultRent?`, `comments?`, `archivedAt?` | Unique (`pgId`, `roomNo`) among unarchived rooms |
| `tenants` | `pgId`, `name`, `email?` (normalised), `phone?` (10 digits), `foodPlans`: changes `{ from, meal?, plan }` with plan `veg` \| `nonVeg` \| `none`, `joinedVia`: `link` \| `admin`, `dismissedAt?`, `notes?`, `createdAt` | The person. Unique (`pgId`, `email`) where an email is set. An email lets the tenant sign in. A tenant with no current stay who joined by link is "waiting for a room", like the old app's unassigned tenants |
| `stays` | `pgId`, `tenantId`, `startDate`, `endDate?`, `rooms` [{`roomId`, `from`, `to?`}], `rent` [{`from`, `amount`}], `deposit`, `continuousStay`, `plannedEndDate?` | One per check-in. `endDate` empty means the stay is current. Room moves and rent changes are dated entries, so history stays exact. Turning continuous stay off sets `plannedEndDate` (by default, the end of the current rent period: the old app's "vacate date") |
| `mealSkips` | `pgId`, `tenantId`, `date`, `meal`: `breakfast` \| `lunch` \| `dinner`, `by`, `createdAt` | Unique (`pgId`, `tenantId`, `date`, `meal`) |
| `absences` | `pgId`, `tenantId`, `from`, `to?`, `by` | "Away from X to Y" skips every meal in that range. With no `to`, it's the old app's "Meal status" switch turned off: meals are paused until the tenant turns them back on |
| `charges` | `pgId`, `tenantId`, `stayId`, `kind`: `deposit` \| `extra` \| `discount`, `amount`, `dueDate`, `description`, `by`, `voidedAt?`, `voidReason?` | Rent is **not** stored; it's calculated from `stays.rent` ([§6](#6-money-rent-charges-payments-and-dues)) |
| `payments` | `pgId`, `tenantId`, `stayId`, `direction`: `in` \| `out` (refund), `amount`, `method`: `cash` \| `upi` \| `bank` \| `other`, `paidOn`, `reference?`, `note?`, `receiptNo`, `by`, `voidedAt?`, `voidReason?` | `receiptNo` comes from `pgs.receiptCounter`, incremented in the same transaction |
| `userSettings` | `_id` (the user's id), `phoneTabs?`, `updatedAt` | One user's own settings across PGs: the phone tab bar's three pages after Today (owner request, 2026-12-13) |

Indexes are created by `npm run db:setup` (an owner step whenever a build step adds any).

## 6. Money: rent, charges, payments and dues

- **As built (`src/domain/`):** `rentPeriods` (rent.ts), `buildLedger` and `settlement` (ledger.ts). Charges have kinds `deposit`, `extra`, `discount` and `depositRelease`, and amounts are always positive. Check-out releases the outstanding deposit as a credit, then refunds what's left (a payment `out`), or leaves it owed.
- **Ranges are half-open everywhere:** a stay covers its start date up to its leaving date, not including it (`stays.ts`).

- **Rent is calculated, not stored.** `rentPeriods(stay, rentRules, until)` lists each period with its dates, due date and amount:
  - `joiningDate` mode: periods start on the joining day each month (the old app's "renewal date").
  - `fixedDay` mode: periods start on `dueDay`. Whether the first partial month is prorated is decided in step 8 ([§15](#15-open-questions)).
  - A rent change applies from its `from` date. Waiving or reducing a month is a `discount` charge.
- **Other charges** (deposit, electricity, damages) are `charges` documents. They're voided, never deleted.
- **Payments** reduce the balance. A deposit refund is a payment with `direction: out`.
- **`ledger()`** merges rent periods, charges and payments into one dated list with a running balance. It returns:
  - `due`: what is owed for everything whose due date has passed;
  - `overdueSince`: the oldest unpaid due date (payments settle the oldest dues first);
  - `deposit held`.
- **The old "due" flag and renewal date:**
  - The 06:00 scheduler that set "due" is replaced by `due > 0` past the grace days. It's always current and needs no job.
  - The old "renewal date" becomes "next due date": the start of the next unpaid rent period.
  - In the old app an admin recorded a payment by moving the renewal date forward. Now they record the payment, and the date moves by itself.
- **Receipts:** every payment gets a receipt number (`<PG code>-<year>-<sequence>`; the format is decided in step 8) and a printable page. "Share on WhatsApp" opens `wa.me/<phone>?text=…`, which is free and needs no API.
- **Paying:** a tenant's dues page shows the PG's UPI QR and, on phones, a "Pay with UPI app" link (`upi://pay?pa=…&pn=…&am=…&tn=…`) with the amount filled in. The money goes straight to the owner. An admin records the payment after seeing it arrive; the app never handles money.
- **Reminders:** "Remind on WhatsApp" on a tenant with dues opens a pre-written message to them. Nothing is sent automatically.

## 7. Meals and the kitchen count

- A tenant **eats a meal** on a date when:
  - they have a stay covering that date, and
  - their food plan for that meal isn't `none` (a change starts at the meal after the last one closed, so a day can be Veg at lunch and Non-Veg at dinner), and
  - they haven't skipped that meal, and
  - no absence covers that date (an open-ended absence, "meals paused", covers every date from its start).

  The default is eating; tenants opt out. The food plan is required when a tenant joins or is added. The old app allowed "Not specified" and counted it as Non-Veg, which made the cook's count wrong.
- **Cut-offs:** each meal closes at a time the PG sets, for example breakfast at 22:00 the day before, lunch at 09:00 and dinner at 16:00. After the cut-off a tenant can't change that meal; an admin still can.
- **`mealCounts(date)`** returns, for each meal, Veg, Non-Veg and total, plus whether its cut-off has passed (final) or not (may still change).
- **The Kitchen link** `/k/<token>` shows today's and tomorrow's counts. It shows no names, phone numbers or money.
  - It needs no sign-in, carries `noindex`, and never loads Tag Manager.
  - The token is 32 random bytes. It's stored (decided in step 6) so admins can show or print the link again; neither link grants much (the Join link only puts someone in "waiting for a room", the Kitchen link shows counts). "Make a new link" replaces it, and the old link stops working at once. The Join link works the same way.
  - The page refreshes itself every minute.
- **History** (the old app's meal-count charts) is the same function run over past dates. The old 05:00, 11:00 and 18:00 snapshot jobs aren't needed.

## 8. Permissions

| What they can do | Tenant (own data) | Admin | Owner |
|---|:-:|:-:|:-:|
| Join a PG through its Join link (any signed-in user who has the link) | ✓ | | |
| See their own stay, room, next due date, dues, payments and receipts; Pay with UPI | ✓ | | |
| Skip their own meals, set absences and pause meals before the cut-off; edit their phone, food plan and continuous stay | ✓ | | |
| Rooms, tenants, stays, meals (any time), charges, payments, receipts, reports, the Join and Kitchen links | | ✓ | ✓ |
| PG settings (name, address, UPI, rent rules, meal cut-offs) | | ✓ | ✓ |
| Invite admins, remove admins (not the owner) | | ✓ | ✓ |
| Leave the PG | | ✓ | |
| Transfer ownership (the old owner becomes an Admin), delete the PG | | | ✓ |

- The table lives in `src/domain/roles.ts` as `MIN_ROLE`, and a unit test checks every cell.
- Every server action, route handler and data load starts with `requireRole(pgId, min)` or `requireTenantSelf(pgId)`. A layout's check never stands in for a page's.
- **Tenants are matched by email:** a signed-in user is a tenant of a PG when a `tenants` record in it has their normalised, Google-verified email. Removing or changing the email removes access on the next request.
- The same person can be an Admin of one PG and a Tenant of another. The dashboard shows both.
- "No access" looks the same whether or not the PG exists, so URLs can't be used to probe for PGs.
- A test reads every `"use server"` file and route handler and fails if an exported function skips the check (ported from Family Tree).

## 9. Flows

- **F1. Sign in:** "Sign in with Google" leads to Better Auth and back to `/dashboard`. A signed-out visit to a private page redirects to `/?returnTo=…`. Google's account chooser appears every time, and an email Google hasn't verified is refused.
- **F2. Create a PG:** name, then optional address and UPI ID. The creator becomes the Owner, and the PG opens on an empty Today page with a "Get started" checklist: add rooms, share the Join link, set rent rules, set meal cut-offs, share the Kitchen link.
- **F3. Invite an admin:** enter their Gmail. They see the invite on their dashboard after signing in, and accept or decline. Invites expire after 14 days.
- **F4. Add rooms:** a comma-separated list of room numbers on one floor with one capacity, as in the old Setup page, plus a "from–to" helper that fills in the list. A room's capacity and comments can be edited; capacity can't go below the current occupants. A room with tenants can't be removed, and a room with history is archived rather than deleted.
- **F5. A tenant joins (the old self sign-up, now per PG):** the admin shares the PG's Join link `/join/<token>` (on WhatsApp, or as a QR on the notice board).
  1. The tenant signs in with Google and confirms name, 10-digit phone and food plan.
  2. They're added to the PG as "waiting for a room" and see that on their own page.
  3. The admin sees a "Waiting for a room" list on Tenants and Today, and either checks them in (F6) or dismisses them.

  "Make a new link" replaces the token. Signing in through a Join link never gives staff access.
- **F6. Check in a tenant:** from the waiting list, or "Add tenant" for someone who won't use the app (name, phone, optional Gmail, food plan). Then:
  - room: the picker shows `501 (3/4)`, and full rooms are disabled, as in the old app;
  - start date, rent (defaults from the room) and deposit.

  This creates a stay, and the deposit becomes a charge. A returning tenant gets a new stay on the same record.
- **F7. Move rooms, change rent, give notice, check out:** each is a dated entry on the stay.
  - Turning continuous stay off sets the planned leaving date, and the tenant then shows under "Leaving soon" on Today (the old "Upcoming Room Vacancies").
  - Check-out sets `endDate` and shows the final settlement: dues, deposit held, refund or adjustment.
- **F8. Meals:** a tenant taps a meal to skip it, sets "Away from X to Y", or flips "Pause meals" (the old Meal status switch). Admins do the same for anyone, at any time. The Meals page and the Kitchen link update on their next load.
- **F9. Record a payment:** amount (defaults to the dues), method, date and reference. A receipt number is issued in the same transaction, with Print and Share on WhatsApp.
- **F10. Reports:** the old two charts, Room Allocation Trend (beds filled against the beds you have) and Meal Preference Trend (each meal, and Veg against Non-Veg), now calculated for any range, plus collections per month. Ranges are 30 or 90 days (`/reports`, `/reports/90`), and 12 months for money.
- **F11. Deploy:** a push to a branch builds a preview against `pg_mgmt_preview`; `main` deploys production.
- **F12. Nightly backup:** GitHub Actions dumps the production database with a read-only user, encrypts it (AES-256-GCM), trial-restores it into a MongoDB inside the runner, and keeps it 90 days as an artifact. `npm run restore` puts one back, refusing a database that has records unless `--replace`.

## 10. UI and look

Designed fresh for this app, not copied from either the old app or Family Tree.

- **Phone first:**
  - Below `lg` (1024 px), the PG pages use a bottom tab bar (Today, then three pages each user chooses, Tenants, Rooms and Money by default, then More) and sheets for forms. The theme is in the account menu. From `lg` there is a left sidebar. Lists are cards below `md` and tables from `md`.
  - Native `<select>` and date inputs, so phones open their own pickers.
  - Touch targets are at least 44 px (`pointer-coarse:`), and pages use `h-dvh` and safe-area padding.
- **Themes:** Day, Night and Follow device (the default), stored in `localStorage`. A small inline script sets the theme before first paint, so the page never flashes the wrong one. Theme tokens are CSS variables (shadcn's convention), so every component follows the theme.
- **A production feel:**
  - one type scale, one radius and one spacing scale;
  - skeletons while pages load; toasts with Undo for reversible actions;
  - empty states that say what to do next;
  - `₹` amounts in tabular figures;
  - confirmation dialogs only for destructive actions;
  - menus and dialogs that animate in, except with `prefers-reduced-motion`.
- **Accessible:** real labels on every field, focus returned after dialogs close, and colour never the only signal (an overdue amount also says "overdue").
- **Food marks:** India's FSSAI symbols (a green dot for Veg, a brown triangle for Non-Veg) wherever a food plan appears.
- Step 2 built the tokens, the shell and a public gallery (`/dev/ui`, and a mock app at `/dev/app`; invented data, `noindex`) so the owner can approve the look before feature screens are built.

## 11. Security and privacy

- **Security headers** on every path: a strict CSP, `frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` that turns off camera, microphone and geolocation, and HSTS. `poweredByHeader` is off. The CSP adds Google Tag Manager's sources for `/` only, and only when `GTM_ID` is set.
- **Google Tag Manager** runs on the landing page only. It never runs on signed-in pages, the Join link, the Kitchen link or receipts, and it's skipped when the address carries `returnTo`. `GTM_ID` is set in Vercel Production only.
- **Server action arguments are untrusted values of any shape.** Ids go through `toObjectId`. Every input is parsed with zod, and objects never reach a query as raw values.
- **Personal data** (tenants' names, phones and emails, money) is visible to that PG's staff and to the tenant themselves only. Search engines see only the landing page.
- **Accepted risk:** anyone with a Google account can create a PG (open sign-up), as in Family Tree. Staff access to an existing PG is by invite only.
- **No rate limit of our own on the Join and Kitchen links (step 11).** Their tokens are 32 random bytes (256 bits), so guessing one is infeasible at any request rate. An in-memory limiter on Vercel counts each instance separately, so it would add little. Vercel's platform DDoS protection applies. If abuse ever shows up, a Vercel Firewall rate-limit rule on `/join/*` and `/k/*` can be added in the dashboard with no code change.
- **Accessibility:** every page is checked against WCAG 2.1 A and AA by axe, with real data, in Day and Night, on a computer and a phone (`e2e/accessibility.spec.ts`).

## 12. Environments

| Environment | Trigger | URL | Database |
|---|---|---|---|
| Local | `npm run dev` | `http://localhost:3000` | `pg_mgmt_dev` |
| Preview | Push to any branch other than `main` | a `*.vercel.app` URL per branch | `pg_mgmt_preview` |
| Production | Push to `main` | `https://pg-manage-easy.vercel.app` | `pg_mgmt` |
| End-to-end tests | `npm run test:e2e` | `http://localhost:3100` (a production build) | `pg_mgmt_test_<time>_e2e`, seeded and removed per run |

- **The existing Atlas M0 cluster** (`cluster0`, the old app's), one database per environment. Production uses `pg_mgmt`, which still holds the old app's test collections (`admins`, `tenants`, `rooms`, `allocation_stats`, `meal_stats`). `tenants` and `rooms` clash with the new app's, so in step 3 the old collections are dropped and the old Render backend is switched off (§15 question 8, settled 2026-12-10).
- **Function region:** the cluster runs on AWS Mumbai (`ap-south-1`), so `vercel.json` sets `regions: ["bom1"]`. Each page makes several database calls, so the functions run next to the database, and the users are in India too.
- **Database users:** the app gets its own read/write user with a strong generated password. Vercel has no fixed IPs, so Network Access must allow `0.0.0.0/0`, and the password is the only lock. The old app's user (whose weak password sits in the uncommitted `application.properties`) is deleted in step 12, or earlier if the old app is switched off.
- **Google sign-in on previews** goes through production with Better Auth's OAuth proxy, as in Family Tree. Google only lists the localhost and production redirect URIs.
- Each deployment trusts exact origins only, never `*.vercel.app`.

## 13. Configuration

| Variable | Used by | Notes |
|---|---|---|
| `MONGODB_URI` | App; CI | A read/write user (no admin). CI uses its own test user |
| `MONGODB_DB` | App | `pg_mgmt`, `pg_mgmt_preview` or `pg_mgmt_dev` |
| `BETTER_AUTH_SECRET` | App | Random, 32+ bytes; different in Production and Preview |
| `BETTER_AUTH_URL` | App | Locally and in Production; not set on previews |
| `OAUTH_PROXY_SECRET` | App (Vercel) | The same value in Production and Preview |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | App | A new OAuth client for this app |
| `GTM_ID` | App (Production only) | Read at build time; anything but a `GTM-…` id is ignored |
| `MONGODB_BACKUP_URI`, `BACKUP_ENCRYPTION_KEY` | GitHub Actions | A read-only user; a 32-byte base64 key, also kept in the owner's password manager |
| `SMOKE_URL` | Smoke test | Production unless set |
| `VERCEL_*` | App | Vercel's system variables (exposed) |

## 14. Limits

| Limit | Free tier | Expected use |
|---|---|---|
| Atlas M0 storage | 512 MB | A PG with 50 tenants writes well under 5 MB a year (skips are the biggest collection) |
| Vercel Hobby | Personal, non-commercial use; function and bandwidth quotas | A handful of staff and tenants per PG |
| Better Auth sign-in rate limit | 3 tries per 10 s per IP in production builds | Fine for people; the e2e tests sign in through a fixture |

If the app ever becomes a paid service, Vercel Hobby no longer applies (Pro is about $20 a month).

## 15. Open questions

Each is settled in the step named, then recorded here and in FEATURES.md Decisions.

1. **Settled 2026-12-10:** production is `https://pg-manage-easy.vercel.app` (`pg-manager`, `pg-mgmt`, `pg-management`, `mypgmanager` and `pg-manager-app` were taken). The region is `bom1`, next to the cluster on AWS Mumbai.
2. **Settled 2026-12-10 (owner confirmed the default):** in `fixedDay` mode the first partial month is prorated by days, to the rupee. Leaving during a period charges the whole period (an admin can add a discount). There's no notice period. (`src/domain/rent.ts`)
3. **Settled 2026-12-10 (owner confirmed the default):** receipt numbers are the PG's initials and a running number, `SSR-0042` (`src/domain/receipts.ts`).
4. **Settled 2026-12-10 (owner confirmed the default):** a deposit can be paid in parts. Payments settle the oldest dues first, and the ledger shows how much of the deposit is held (`src/domain/ledger.ts`).
5. **Settled 2026-12-10, changed 2026-12-13 (owner request):** a food-plan change applies from the next meal still open (for example today's dinner), not the next breakfast. Each change in `tenants.foodPlans` records its first day and meal (`meal`; absent on older records means breakfast). Skips can be set up to 60 days ahead (`src/domain/meals.ts`).
6. **Settled 2026-12-10:** hand-made SVG charts (`src/components/charts/`), no chart library. Four charts need only a line and a bar chart. Drawing them at the container's measured width keeps text readable on a phone, and saves about 100 KB of Recharts on every Reports visit. Each has a hover tooltip and a "Show as a table" view, and uses the `--chart-1..3` tokens (validated for colour blindness in both themes).
7. **Later:** phone OTP sign-in. It needs a paid SMS provider ([IDEAS.md](IDEAS.md)).
8. **Settled 2026-12-10:** in step 3, the old app's collections in `pg_mgmt` (`admins`, `tenants`, `rooms`, `allocation_stats`, `meal_stats`) are dropped and the old Render backend is switched off. It's unused and its data is test-only. The old code stays in the repo until step 12.
