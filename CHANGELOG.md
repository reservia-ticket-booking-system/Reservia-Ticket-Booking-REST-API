# Changelog

All notable changes to Reservia are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Newest changes go under **Unreleased** until a release is tagged.

## [Unreleased]

### Added

- `docs/LAUNCH_BRIEF.md`: goal, 7-day plan, faculty requirements and working
  rules for the launch.
- `CLAUDE.md`: project rules and context for coding agents.
- `docs/decisions/` with ADR 0001 (decision records and launch baseline).
- `CHANGELOG.md` (this file).

### Changed

- `reservia/.env.example`: grouped variables by area, moved
  `PAYMENT_GRACE_MINUTES` under its own Payments section (note: no code reads
  it yet), added comments, and
  added commented-out placeholders for the planned Redis, rate-limit, CORS and
  NestJS Observe settings. No new variables are read by the app yet.

## [0.0.1] - 2026-12-17

- Baseline: NestJS backend as merged to `main` at `c2ff488` (auth, locations,
  users, resources, seats, holds, bookings, payments, tickets, mail, audit
  log).
