# PG Manager — Features

**Design:** [ARCHITECTURE.md](ARCHITECTURE.md) · **Build plan:** [BUILD_PLAN.md](BUILD_PLAN.md) · **Later ideas:** [IDEAS.md](IDEAS.md)

This file holds the owner's requirements, how every feature of the old app carries over, and the decisions agreed so far.

## Requirements

From the owner, 2026-12-10:

- The app was built in October 2025 (Angular + Spring Boot, on Render) and hasn't been used since. It's being revived to give to the owner's PG manager.
- Rethink the architecture and tool stack before improving it. Choose between Render (with its 10-minute liveness ping) and Vercel, and between Angular + Spring Boot and something else.
- Make it responsive, add Google Tag Manager tracking and a day/night theme, give it a production look, and add any generic good features from the parallel "Family Tree with AI" project.
- **The app must keep every feature it has now.**
- The UI and look can be improved or started from scratch. Family Tree's design is a reference only.
- **Personal use**, not commercial.
- **Several PGs**, like Family Tree's groups: a Google account creates a PG with a name, can add admins and transfer ownership, and can create more than one PG. A signed-in admin sees only the PGs they run or were invited to.
- Google sign-in for now. The owner asked whether phone-number OTP is possible for free: it isn't, really ([IDEAS.md](IDEAS.md)).
- Take the cheapest path to a polished app.
- The existing database holds test data only.
- Tag Manager: the recommended setup, without loss of privacy. The container ID hasn't been created yet.
- New features: **rent collection and payment history**, and **a daily meal count for the cook**.

## Parity with the old app

Every feature of the Angular + Spring Boot app, read from its code on 2026-12-10, and where it goes. The final check (step 11) goes through this table on the live site.

| Old app | Where it is now | Step |
|---|---|---|
| **Landing page** with Admin Login and User Login | One landing page with "Sign in with Google". What you see afterwards depends on your role in each PG | 3, 10 |
| **Admin sign-in** (any Google account became an admin) | A Google account creates PGs and is Owner of them; admins join by invite only | 3, 4 |
| **Tenant sign-in**: any Google account became a tenant with no room | The PG's **Join link**: sign in, confirm phone and food plan, then "waiting for a room" | 6 |
| Header: brand, theme toggle, nav (Home, Setup, Rooms, Tenants, Report), "Hi, name", Logout, phone menu | App shell: PG switcher, nav (Today, Rooms, Tenants, Meals, Money, Reports, Settings), theme menu, account menu with photo. Bottom tab bar on phones | 2, 4 |
| **Theme**: light/dark toggle, follows the device until chosen, remembered | Day, Night or **Follow device** (the "reset to system" option from the owner's notes), with no flash on load | 2 |
| **Home → Meal Preference Status**: active tenants, Veg, Non-Veg | Today → today's meals: Breakfast, Lunch and Dinner, each with Veg, Non-Veg and total, and whether its cut-off has passed | 7, 9 |
| **Home → Allocation Status**: total capacity, allocated beds, vacant beds | Today → beds: total, filled, vacant | 5, 9 |
| **Home → Payment Due Tenants** (room, renewal date, name) | Today → dues: room, name, amount, overdue since | 8, 9 |
| **Home → Upcoming Room Vacancies** (continuous stay off; room, vacate date, name) | Today → **Leaving soon**: room, name, planned leaving date | 6, 9 |
| **Rooms**: grouped by floor, floor filter, room cards with capacity, occupied and comments, shaded by how full | Rooms page: a panel per floor (rooms, beds filled and free), floor buttons with free beds, and who is in each bed | 5, 6, owner request |
| **Setup → Update capacity and comments** (capacity can't go below allocated) | Room → Edit, with the same rule | 5 |
| **Setup → Add rooms**: floor, comma-separated room numbers (letters, digits, hyphens), capacity at least 1 | "Add a floor" (next floor suggested), or "Add rooms" on a floor's panel; the same form, plus a from–to helper starting at the next room number | 5, owner request |
| **Setup → Delete room** (refused while tenants are allocated) | Remove room: refused while occupied, and archived (not deleted) once it has history | 5 |
| **Tenants list**: search by name or room; meal status, name, phone, food preference, room, renewal date, continuous stay, payment due; cards on phones | Tenants: the same columns (next due date replaces renewal date, and dues are an amount), filters Current / Waiting / Past, cards on phones | 6, 8 |
| **Tenants → assign room** from a dropdown (`501 (3/4)`, full rooms disabled, or Unassigned) | Check in and Move room, with the same picker. "Unassigned" becomes check-out | 6 |
| **Tenants → renewal date** (not in the past, clearable; setting it cleared "due") | Next due date, calculated from rent periods and payments. Recording a payment moves it | 8 |
| **Report → Room Allocation Trend** (allocated and vacant beds, a 04:00 snapshot) | Reports → Beds filled, against the beds you have: calculated, so no snapshot can be missed | 9 |
| **Report → Meal Preference Trend** (total, Veg and Non-Veg at 05:00, 11:00 and 18:00) | Reports → Meals (each meal) and Veg and Non-Veg, calculated for 30 or 90 days | 9 |
| **Tenant profile**: photo or initial, name, email, Active/Inactive chip | My stay (`/me/<pg>`): the same header | 6 |
| **Tenant → Meal status switch** (pauses all meals) | **Pause meals**, plus per-meal skips and "Away from X to Y" | 7 |
| **Tenant → Continuous stay switch** | The same switch. Turning it off shows the planned leaving date | 6 |
| **Tenant → phone** (exactly 10 digits) and **meal preference** (Veg, Non-Veg, Not specified) | Phone with the same rule; food plan Veg, Non-Veg or No food (required) | 6 |
| **Tenant → room, renewal date, payment due (Yes/No)**, Refresh | Room, next due date, dues amount with receipts, Pay with UPI. Pages load fresh, so no Refresh button is needed | 6, 8 |
| Scheduled jobs: due marking 06:00, allocation 04:00, meals 05:00/11:00/18:00 | Calculated when read ([ARCHITECTURE §2](ARCHITECTURE.md#2-key-design-decisions)) | 7, 8, 9 |
| Render heartbeat log and UptimeRobot ping | Not needed: Vercel functions don't sleep the same way | 1 |
| Actuator health, liveness and readiness; Prometheus metrics; Grafana guide | `/api/health`, Vercel logs and Speed Insights, the production smoke test. Prometheus and Grafana are dropped (agreed) | 1, 11 |
| CORS, JWT, security headers (CSP, HSTS, Referrer and Permissions policy, frame options) | One origin, so no CORS. Better Auth sessions. The same headers, stricter | 3, 11 |
| Responsive layout, dark mode | Phone first throughout | every step |

## Decisions (agreed 2026-12-10)

### Stack and hosting
- **Rewrite as one Next.js app on Vercel Hobby** (option C). Vercel can't run Spring Boot, and Family Tree's features carry over directly in React and Tailwind.
- **MongoDB Atlas M0: the existing cluster**, database `pg_mgmt` (with `pg_mgmt_preview` and `pg_mgmt_dev`), on AWS Mumbai (`ap-south-1`), with Vercel functions in `bom1`.
- **The old app's collections in `pg_mgmt` are dropped in step 3**, and its Render backend is switched off then. It's unused and holds only test data.
- **Brand "PG Manager"** at `https://pg-manage-easy.vercel.app` (2026-12-10). A custom domain can be added later.
- **shadcn/ui + Tailwind v4** for the UI kit, rather than hand-building every component as Family Tree did.
- **Drop Prometheus and Grafana.**
- **No migration.** The old database holds only test data.
- **The same repo.** The new app lives at the root; the old app's folders were deleted in step 12 (2026-12-10) and its code is on the `legacy-angular-spring` branch.

### People and access
- **Several PGs per account**, with roles Owner, Admin and Tenant ([ARCHITECTURE §8](ARCHITECTURE.md#8-permissions)). Admins can do everything except transfer ownership and delete the PG.
- **Tenants may sign in (optional).** They join through the PG's Join link, or an admin adds them, with or without a Gmail. Admins can do everything on a tenant's behalf.
- **Tenants can be deleted** (owner request, 2026-12-10), with their whole history, after a confirmation listing what goes. It's meant for mistakes and test entries: someone who left is checked out and keeps their receipts.
- **Google sign-in only for now**, built so phone OTP can be added later.
- **English only.**

### Meals
- Breakfast, Lunch and Dinner. Tenants eat unless they skip. Food plan is Veg, Non-Veg or No food.
- Per-PG cut-offs (defaults: breakfast 22:00 the day before, lunch 09:00, dinner 16:00). "Away from X to Y" and "Pause meals" are both available.
- **The cook gets a Kitchen link:** no sign-in, revocable, counts only (no names or money).

### Money
- **Rent due date:** each PG chooses a fixed day of the month or each tenant's joining date. Rent is set per tenant, defaulting from the room.
- **What's tracked:** partial payments, method (Cash, UPI, Bank or Other), security deposit (collected, then refunded or adjusted at exit), and one-off extra charges and discounts. No late fees for now.
- **Record-keeping only.** The PG's own UPI QR and a "Pay with UPI app" link send money straight to the owner. No payment gateway.
- **Paid at check-in** (owner request, 2026-12-10): the first month's rent and the deposit can be marked paid while checking in, as one payment with a receipt. Both start unticked.
- **Receipts** can be printed or shared on WhatsApp (a `wa.me` link). WhatsApp reminders are written by the app and sent by the admin.

### Look and tracking
- **Designed fresh, phone first.** The owner approves the look in step 2 before feature screens are built.
- **Day, Night and Follow device** themes.
- **Gradient look** (owner request, 2026-12-10): a teal to ocean-blue brand gradient on primary buttons, the logo and the active page, with soft tints and a glow behind each page.
- **Installable** (owner request, 2026-12-10): "Install app" in Chrome and "Add to Home Screen" in Safari, opening full screen with the PG Manager icon. No offline mode.
- **Google Tag Manager** on the landing page only, and only in production.

### Money and meals details (confirmed 2026-12-10)
- Fixed-day rent: the first partial month is charged by days, to the rupee. Leaving during a period charges the whole period; an admin can add a discount. No notice period.
- Receipt numbers: the PG's initials and a running number (`SSR-0042`).
- A deposit can be paid in parts.
- A food-plan change applies from the next meal still open, for example today's dinner (owner request, 2026-12-13; it was the next open breakfast). Tenants can skip meals up to 60 days ahead.

### Today and reports (step 9, 2026-12-10)
- **Charts are hand-made SVG**, with no chart library: lighter on phones, and every chart has a hover tooltip and a "Show as a table" view.
- **Reports:** Beds filled (against capacity), Meals (Breakfast, Lunch, Dinner), Veg and Non-Veg, and Collections per month. 30 or 90 days; money covers 12 months. Averages count only the days the PG had beds.
- **Today** shows the meal of the moment: breakfast until 10:00, lunch until 15:00, then dinner.

### Landing page (step 10, 2026-12-10)
- **Pictures of the app are drawn live** from its own components with invented data, instead of screenshots: they follow the visitor's Day or Night choice and always match the current design.
- **Copy:** free with no ads; the privacy facts (each PG's data seen only by its staff, no trackers after sign-in, the cook sees counts only, no payment gateway, stored in Mumbai); and seven FAQ answers.
- **Search engines see the landing page only**, and only on production.

### Backups and hardening (step 11, 2026-12-10)
- **Nightly encrypted backup**, trial-restored and kept 90 days, as in Family Tree. Sign-in sessions aren't backed up: after a restore, everyone signs in again.
- **No extra rate limit on the Join and Kitchen links:** their 256-bit tokens can't be guessed ([ARCHITECTURE §11](ARCHITECTURE.md#11-security-and-privacy)).
- **Speed Insights** measures real visitors' page speed (Vercel's free tier).

### Rooms by floor (owner request, 2026-12-10)
- Rooms are added floor by floor and shown floor by floor, as in the old app. Floors run basements, ground (G), then 1, 2, 3…

### Phone checks (owner requests, 2026-12-13)
- **Today's cards are links:** Beds filled to Rooms, the next meal to Meals, Dues to Money, Waiting for a room to Tenants on the Waiting tab (`#waiting`).
- **Tab bar:** Today is always first. Each user chooses the other three and their order (More → Arrange the tab bar), saved to their account. The default is Tenants, Rooms, Money; Meals moved under More.
- **Today's header** has Add tenant and Record payment (the same dialogs as on Tenants and Money) instead of links to those pages.
- **Tenants on phones:** Add tenant sits on the Current / Waiting / Past row, on the right ("Add" below 400 px wide), saving a row.
- **Paying rent by UPI (tenant's page):** the QR is centred on phones. Phones get a button per app: Google Pay, PhonePe, Paytm, CRED and Amazon Pay, each opening the app with its own link (`phonepe://…`, `tez://…`), tested on an iPhone and on Android. A plain UPI link failed both ways: an iPhone sent it straight to WhatsApp (whose UPI payments stop at ₹2,000), and Chrome on Android did nothing; Android intent links opened the Play Store. So "Another UPI app" (the plain link) shows on iPhones only. `/dev/upi` lists every kind of link per app, numbered, for checking on a real phone. The app links can only be checked on a phone with each app installed. The apps show their own logos, and the UPI logo appears under the QR, on receipts and in the Payments list (owner-supplied files). Under the QR, **Copy UPI ID** and **Save QR** (iPhone: the share sheet, to save it to Photos; elsewhere a PNG download) let a tenant pay any amount by typing the ID or scanning the saved QR in their app. CRED takes payment links to a personal UPI ID only up to ₹2,000 (owner tested; the other four apps took more), so its tile says "up to ₹2,000" above that and points to Copy UPI ID. A business UPI ID would lift that limit.
- **Meals, "Who eats":** no full list (it grew too long on phones). Search for a tenant by name, room or phone, then tap Breakfast, Lunch or Dinner to skip it or put it back; "Skipping only" lists everyone who skips a meal or is away. Each match shows its room.
- **Theme** is chosen in the account menu (the photo at the top right), on every signed-in page.
- **WhatsApp buttons** use WhatsApp's mark. The dues reminder shows for everyone: without a saved phone, WhatsApp asks which chat to send it to.
- **A food-plan change** starts at the next meal still open. Until then, pages show today's plan with what comes next ("Veg → Non-Veg from dinner, 13 Dec"), the edit form shows the new plan, and saving says when it starts. Before this, the form showed today's plan again after saving, so the change looked lost, and saving the form again silently undid it.
- **iPhone date and time fields** take the page's width and height (Safari's own sizing pushed them past the edge).

### Open
See [ARCHITECTURE §15](ARCHITECTURE.md#15-open-questions). Each question is settled at its step and recorded here.
