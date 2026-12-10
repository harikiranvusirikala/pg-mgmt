# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Start here: a rewrite is planned

The app is being rewritten as one Next.js app on Vercel (decided 2026-12-10). Read these before changing anything:

- [docs/BUILD_PLAN.md](../docs/BUILD_PLAN.md): the steps and their Progress table. Expand a step's section and agree it with the owner before building it, build one step at a time, and stop for the owner's OK at the end of each.
- [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md): the blueprint (data model §5, money §6, meals §7, permissions §8, flows §9, environments §12, open questions §15).
- [docs/FEATURES.md](../docs/FEATURES.md): the owner's requirements, the **parity table** (every feature of the old app must survive the rewrite), and the agreed decisions.
- [docs/IDEAS.md](../docs/IDEAS.md): candidate features, none agreed.

The parallel project `~/GitHub/Family Tree with AI` uses the same stack and is the reference for patterns: Better Auth, permissions, security headers, the theme script, Tag Manager, backups and tests. Read its code rather than guessing. Its design is not to be copied.

The new app uses the existing Atlas cluster: `pg_mgmt` (production), `pg_mgmt_preview` and `pg_mgmt_dev`. Never commit the `.rtf` notes at the repo root (`mgmt notes.rtf` holds the old OAuth client secret) or the uncommitted `application.properties` (real credentials).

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
