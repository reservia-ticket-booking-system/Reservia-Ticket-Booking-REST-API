# Changelog

All notable changes to Reservia are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Newest changes go under **Unreleased** until a release is tagged.

## [Unreleased]

### Added

- Live seat map: `GET /resources/:id/seat-map/live`. See ADR 0008.
- The admin pastes bKash messages and matching payments are confirmed:
  `POST /payments/bkash/match`.
- Ticket code that changes every 30 seconds: `GET /tickets/:id/code-key` and
  `POST /tickets/scan`. The audit log says if a check-in was by code or by hand.
- Event list: price filter, five ways to sort, and the number of free seats.
- Payment search by transaction ID or bKash number for the admin.
- Dashboard data for a busy-hours chart and a price and sales scatter chart.
- Admin and organizer numbers are cached for a minute. New env variable
  `STATS_CACHE_SECONDS`. See ADR 0007.
- Stay logged in for 7 days (admins 1 day) with a refresh cookie:
  `POST /auth/refresh`. See ADR 0006.
- Real logout: `POST /auth/logout` and `POST /auth/logout-all`.
- Login stops for 15 minutes after 5 wrong passwords from one IP, or 20 from
  everywhere. The owner gets a mail about the second one.
- New env variables: `SESSION_DAYS`, `ADMIN_SESSION_DAYS`,
  `LOGIN_TRIES_PER_IP`, `LOGIN_TRIES_PER_ACCOUNT`, `LOGIN_LOCK_MINUTES`.
- Events have a description and a poster: `PUT` and `DELETE
  /resources/:id/poster`. New env variable `UPLOAD_DIR`.
- `PATCH /auth/me`: everyone can change their own name and phone number.
- Email verification with a 6-digit code, and Google login. See ADR 0005.
- bKash payment with a transaction ID: an admin confirms, rejects or marks the
  refund. Every decision is in the audit log.
- New env variables: `EMAIL_CODE_MINUTES`, `GOOGLE_CLIENT_ID`, `BKASH_NUMBER`,
  `BKASH_ACCOUNT_TYPE`, `PAYMENT_REVIEW_HOURS`, `PAYMENT_ALERT_EMAIL`,
  `MOCK_PAYMENTS`.
- Forgot and reset password. Older tokens stop working after a password change.
- Dashboard numbers: `/stats/admin`, `/stats/organizer` and `/stats/me`.
- `GET /health` and `npm run seed:demo`.
- e2e tests on real PostgreSQL and Redis: booking flow, same-seat race, double
  payment, expiry, refund, password reset, stats and rate limit.
- Payments and cancellations no longer wait for the mail server.
- `/security/ip-blocks` answers `503` instead of `500` when Redis is down.
- New env variables: `PASSWORD_RESET_MINUTES`, `FRONTEND_URL`, `APP_TIMEZONE`.
- Security headers with `helmet` and a CORS allow-list (`CORS_ORIGINS`).
- Redis-backed rate limiting: 100 requests/minute per IP on all routes and
  10/minute on login, register and change-password. See ADR 0004.
- IP blocking in Redis: automatic after repeated rate-limit hits, plus admin
  endpoints `GET/POST /security/ip-blocks` and
  `DELETE /security/ip-blocks/:ip`.
- `TRUST_PROXY` so the real client IP is used behind nginx (rate limits,
  blocks and the audit log).
- New env variables: `CORS_ORIGINS`, `TRUST_PROXY`, `REDIS_*`,
  `RATE_LIMIT_*`, `IP_BLOCK_*`, `IP_ALLOWLIST`.
- Database migrations: `InitialSchema` (the current schema) and
  `AddQueryIndexes` (17 indexes on foreign keys and common filters). See ADR
  0003.
- npm scripts `migration:generate`, `migration:create`, `migration:show`,
  `migration:check` and `migration:run:prod`.
- Env variable `DATABASE_MIGRATIONS_RUN` (default `false`) to apply pending
  migrations on start-up.
- `docs/PROGRESS.md`: task status and PR links.
- `docs/LAUNCH_BRIEF.md`: goal, 7-day plan, faculty requirements and working
  rules for the launch.
- Project guide with the working rules (now `docs/PROJECT_GUIDE.md`).
- `docs/decisions/` with ADR 0001 (decision records and launch baseline).
- `CHANGELOG.md` (this file).

### Changed

- `/api/docs` is closed in production. `SWAGGER_ENABLED=true` opens it.
- Mails are sent with `nodemailer` directly. `@nestjs-modules/mailer` is gone, and
  with it the last `npm audit` warnings of the production packages.
- The access token works for 15 minutes, it was an hour. Tokens from before this
  change stop working, so everybody logs in once more.
- Shorter routes: `POST /bookings` instead of `POST /bookings/create-booking`,
  `PATCH /locations/:id` instead of `PATCH /locations/updateLocationPartially/:id`,
  and the same for users, resources, seats, holds and payments.
- Emails are saved and compared in lower case.
- The unused `PAYMENT_GRACE_MINUTES` is gone from `.env.example`.
- All documents moved into `docs/`; `reservia/` holds code and config only
  (ADR 0002).
- Branching: work goes into `dev`; `main` is updated on launch day
  (ADR 0002).
- Code comments removed from the backend.
- TypeORM `synchronize` is off; the schema is managed by migrations only.
  Old local databases must be dropped and recreated once.
- The CLI data source now loads all entities (it listed only three).
- `dotenv` is now a direct dependency.
- `reservia/.env.example`: grouped variables by area, moved
  `PAYMENT_GRACE_MINUTES` under its own Payments section (note: no code reads
  it yet), added comments, and
  added commented-out placeholders for the planned Redis, rate-limit, CORS and
  NestJS Observe settings. No new variables are read by the app yet.

### Fixed

- `null` in a field that needs a value, such as `{ "name": null }`, now gives
  `400`. It was a `500` on users, resources and seats.
- The 12 failing scaffold unit tests now provide mocks for their
  dependencies, so `npm test` passes.

## [0.0.1] - 2026-12-17

- Baseline: NestJS backend as merged to `main` at `c2ff488` (auth, locations,
  users, resources, seats, holds, bookings, payments, tickets, mail, audit
  log).
