# PG Manager — Later ideas

None of these is agreed. A chosen idea gets its own BUILD_PLAN section and questions first.

## From the owner's notes (October 2025)

These come from the "New Features" list in `mgmt notes.rtf`. Items already in the plan are marked.

| Idea | Status |
|---|---|
| Tenant self-service portal | In the plan (steps 6–8) |
| Payment history view; upload receipts for offline payments | Payment history and receipts are in the plan (step 8). Tenants uploading a payment screenshot is not |
| Dark/light theme with a "reset to system" option | In the plan (step 2: Follow device) |
| Responsive landing page with a feature tour | In the plan (step 10); testimonials aren't |
| Time-series cards (occupancy %, churn, revenue) and a Veg/Non-Veg trend | Occupancy, meals and collections are in the plan (step 9); churn and forecasts aren't |
| Leave requests and planned departures that alert admins | Partly: "Away" (step 7) and "Leaving soon" (step 6). No alerts |
| Room-move requests with admin approval (the draft `PENDING` request in the notes) | Later |
| Bulk tenant import/export (CSV/Excel) with a preview | Later; a CSV export of payments is cheap to add in step 8 or 9 if wanted |
| Room capacity planner (under/over-used floors) | Later |
| Automatic reminders (email/SMS) for rent due or ending stays | Later. Needs a paid SMS/WhatsApp provider; step 8 gives one-tap WhatsApp messages the admin sends |
| Maintenance tickets linked to rooms and tenants | Later |
| Activity log (sign-ins, profile changes, room assignments) | Later |
| A staff role with limited permissions | Later (for example, an Admin who can't see money) |
| Two-factor sign-in for admins | Google accounts already offer 2-Step Verification |
| In-app notification badge | Later |
| Payment gateway (Razorpay/Stripe) | Not planned. About 2% per payment, and it would make the app commercial |

## Raised during planning (2026-12-10)

- **Phone OTP sign-in:** not free. As far as known on 2026-12-10, Firebase phone auth needs a billing-enabled plan and charges per SMS, Indian SMS providers need DLT registration, and WhatsApp OTP is charged per message. Better Auth's phone-number plugin takes any sender, so it can be added when a paid sender is acceptable.
- **"I've paid" from tenants:** a tenant enters the UPI reference after paying, and an admin confirms it into a payment.
- **Telugu and Hindi** for tenant and kitchen pages.
- **Install as an app (PWA)** on the manager's home screen.
- **Expenses** (groceries, electricity, salaries) beside collections, for a simple monthly profit view.
- **Notices board** for tenants (water cut, rent change).
