# Changelog

All notable changes to Reservia are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Newest changes go under **Unreleased** until a release is tagged.

## [Unreleased]

### Added

- Postman collection in `docs/postman/` that tests all endpoints in one run,
  including two customers taking the same seat at the same moment.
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

- The 12 failing scaffold unit tests now provide mocks for their
  dependencies, so `npm test` passes.

## [0.0.1] - 2026-12-17

- Baseline: NestJS backend as merged to `main` at `c2ff488` (auth, locations,
  users, resources, seats, holds, bookings, payments, tickets, mail, audit
  log).
