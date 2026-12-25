# Project Guide

Working rules for everyone on this repository. The goal, scope and schedule
live in [LAUNCH_BRIEF.md](LAUNCH_BRIEF.md). If this file and the brief
disagree, the brief wins; fix this file.

## Roles

- **Product Owner (PO):** M. Jahan Walid. Reviews and merges every PR and
  makes the final call on scope, money and external accounts.
- **Tech lead:** plans, implements, reviews and reports.
- **Team member:** Pronoy.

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

## Repository layout

- `reservia/` – the NestJS 12 backend. **Code and its config only**: no
  READMEs, notes or code comments. Run npm commands from here.
- `reservia-frontend/` – the Next.js website.
- `docker-compose.yml`, `nginx/`, `.env.example` – run everything together, see
  [DOCKER.md](DOCKER.md).
- `monitoring/` – dashboard, logs and alerts, see [MONITORING.md](MONITORING.md).
- `k8s/` – the same on a local Kubernetes cluster, see
  [KUBERNETES.md](KUBERNETES.md).
- `README.md` – what Reservia is and how to start it. It has no links into `docs/`.
- `docs/` – every other document. The team deletes this folder before the
  defence, so nothing in the code may depend on it.
  - `PROJECT_GUIDE.md` – this file.
  - `LAUNCH_BRIEF.md` – goal, plan, requirements.
  - `PROGRESS.md` – task status, PR links, live link.
  - `CHANGELOG.md` – changes, newest first, `Unreleased` on top.
  - `SECURITY_TESTS.md`, `COST_ESTIMATE.md` – results of the security test, costs.
  - `decisions/` – one ADR per decision (`NNNN-short-title.md`, never
    renumbered).
  - `backend/` – backend README, the team's original README and the NestJS
    Observe notes.

## Branches

- `main` – what is live. Only updated from `dev` on release (launch) day.
- `dev` – integration branch. Every feature PR goes into `dev`.
- Work branches start from `dev`:
  - `feature/<name>` – new functionality
  - `fix/<name>` – bug fixes
  - `chore/<name>` – tooling, config, structure
  - `ci/<name>` – pipelines
  - `docs/<name>` – documents only
- The PO merges PRs into `dev` and, on launch day, `dev` into `main`.
- If something lands on `main` directly, bring it into `dev` right away so
  the two never drift apart.

## Commits and PRs

- Plain, human commit messages. Short when the change is small, a few lines
  of body when it needs explaining. Conventional prefix (`feat:`, `fix:`,
  `chore:`, `docs:`, `test:`, `refactor:`, `ci:`).
- Author: M Jahan Walid. No tool names or generator lines anywhere.
- Every PR says what changed, why, how it was tested, decisions taken and
  what is next.

## Backend rules

- **Harden and extend, do not rewrite.** Keep existing modules, entities and
  API contracts unless an ADR says otherwise.
- No comments in code. Explanations go into the ADRs and PR descriptions.
- Schema changes go through migrations only (ADR 0003, backend README):
  change the entity, `npm run migration:generate`, review, commit both.
  `npm run migration:check` must report no changes.
- Every new env variable is added to `reservia/src/config/env.validation.ts`
  **and** `reservia/.env.example` in the same PR.
- Before a PR: `npm run lint`, `npm test` and `npm run build` pass in
  `reservia/`.

## Production data

When a task depends on how the app behaves in production, work from NestJS
Observe data (see `backend/AGENTS.md`). Observe is **not wired up yet**:
linking it connects an external account and may need a paid plan, so ask
the PO first.

## Working rules

- **Ask the PO before:** anything destructive, paid services, connecting
  external accounts, sensitive credentials, production deploys, major
  architecture changes. Decide routine, reversible things yourself and note
  them in the PR description.
- **Never commit secrets.** `.env` stays out of Git; keep `.env.example`
  current with safe placeholder values.
- Before adopting a popular library or tool, tell the PO in one line why.
- Record each real decision as an ADR in `docs/decisions/` and add a line
  to `docs/CHANGELOG.md` under `Unreleased`.
- Keep `docs/PROGRESS.md` current after every PR.
- Report progress in short updates: done, next, blocked. Replies to the PO
  in Bengali.

## Open decisions (ask before acting)

- Hosting provider(s): to be bought; choose together with the PO.
- Payment gateway: real gateway in sandbox mode for launch; live money needs
  business documents later.
