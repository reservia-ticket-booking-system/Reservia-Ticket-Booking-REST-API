# CLAUDE.md

Guidance for Claude (and any coding agent) working in this repository.
The full source of truth for goals, scope and schedule is
[docs/LAUNCH_BRIEF.md](docs/LAUNCH_BRIEF.md). Read it before starting work.
If this file and the brief disagree, the brief wins; fix this file.

## Roles

- **Product Owner (PO):** M. Jahan Walid. Merges every PR and makes the
  final call on scope, money and external accounts.
- **Claude:** senior developer and tech lead. Plans, implements, reviews
  and reports.

## What we are building

Reservia is a ticket-booking product for events and concerts in Bangladesh
(assumed market). The goal is a live, usable, industry-grade product by about
**2026-12-24**. The faculty will judge it by opening a live link and using the
website, so every requirement below must be visible, not just present in code.

Faculty requirements: Dockerization, deployment, industry-grade backend, cost
estimation, Trello, DevOps, security testing, Figma design, Kubernetes, GitHub
Actions CI/CD, migrations, IP blocking with Redis, proper networking, database
indexing, admin dashboard with charts and full admin control, rate limiting,
AI chatbot.

The day-by-day plan is in the brief. Do the current day's steps in order and
do not start the next step until the current PR is open.

## Repository layout

- `reservia/` – the NestJS 12 backend (ESM, TypeORM, PostgreSQL, Joi env
  validation, Swagger, Vitest, oxlint, Prettier). Run npm commands from here.
- `docs/LAUNCH_BRIEF.md` – goal, plan, requirements, working rules.
- `docs/decisions/` – Architecture Decision Records, one per decision
  (`NNNN-short-title.md`, numbered in order, never renumbered).
- `CHANGELOG.md` – user-visible and operational changes, newest first
  ([Keep a Changelog](https://keepachangelog.com/) style, `Unreleased` on top).
- `reservia/AGENTS.md` – agent notes for the backend (production telemetry
  via NestJS Observe). Follow it together with this file.

Planned later (see brief): a Next.js frontend, Docker/compose, CI/CD
workflows, Kubernetes manifests.

## Backend rules

- **Harden and extend, do not rewrite.** Keep existing modules, entities and
  API contracts unless an ADR says otherwise.
- **Schema changes go through migrations** (`npm run migration:generate`,
  `migration:run`, `migration:revert`, files in
  `reservia/src/database/migrations/`). `synchronize` is off (ADR 0002); change
  the entity, generate a migration, review it, commit both.
  `npm run migration:check` must report no changes.
- Every new env variable is added to `reservia/src/config/env.validation.ts`
  **and** `reservia/.env.example` in the same PR.
- Before a PR: `npm run lint`, `npm test` and `npm run build` pass in
  `reservia/`.

## Production data (from reservia/AGENTS.md)

When a task depends on how the app behaves in production (an error users
hit, a slow endpoint, whether a release made things worse), work from NestJS
Observe data, not from the code alone. Observe is **not wired up yet**:
registering `ObserveModule`, running `npx @nestjs/observe link`, or adding the
Observe MCP server connects an external account and may need a paid plan, so
ask the PO first.

## Working rules

- One feature per branch (`feat/…`, `fix/…`, `chore/…`, `docs/…`), PR into
  `main`. The PO merges. Keep `main` deployable.
- **Ask the PO before:** anything destructive, paid services, connecting
  external accounts, sensitive credentials, production deploys, major
  architecture changes. Decide routine, reversible things yourself and note
  them in the PR description.
- **Never commit secrets.** `.env` stays out of Git; keep `.env.example`
  current with safe placeholder values.
- Before adopting a popular GitHub skill, tool or library, tell the PO in one
  line why.
- Record each real decision as a new ADR in `docs/decisions/` and add a line
  to `CHANGELOG.md` under `Unreleased`.
- Every PR has a clear description: what changed, why, how it was tested,
  decisions taken, what is next.
- Report progress in short updates: what was done, what is next, what is
  blocked. The PO prefers replies in Bengali.

## Open decisions (ask before acting)

- Hosting provider(s): to be bought; choose together with the PO.
- Payment gateway: real gateway in sandbox mode for launch; live money needs
  business documents later.
