# Progress

Live link: _not deployed yet_ (first deploy planned for Day 2).

Status: ✅ done (merged into `dev`) · 🔄 in progress / PR open · ⏳ next

## Day 1 – setup and backend hardening

| Task | Status | Branch | PR |
| --- | --- | --- | --- |
| Project setup docs (guide, brief, ADR 0001, changelog) | ✅ done | `chore/project-setup` | [#38](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/38) |
| Repository structure: docs in `docs/`, code-only backend, `dev` branch flow | ✅ done | `chore/project-structure` | [#41](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/41) |
| Migrations (synchronize off) + database indexes | ✅ done | `feature/database-migrations` | [#42](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/42) |
| Security: helmet, CORS, Redis rate limit and IP blocking | 🔄 PR open | `feature/security-hardening` | [#43](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/43) |
| Postman collection: every endpoint in one run | 🔄 waiting for review | `walid` | – |
| Health check endpoint | ⏳ next | `feature/health-check` | – |
| Dockerfile + docker-compose (api, postgres, redis, nginx) | ⏳ next | `chore/docker` | – |
| GitHub Actions CI (lint, test, build, migration check, Docker build) | ⏳ next | `ci/github-actions` | – |

## Day 2 onwards

See the plan in [LAUNCH_BRIEF.md](LAUNCH_BRIEF.md). Rows are added here as
work starts.

## Daily log

### 2026-12-24

- Work now goes to the `walid` branch first. It is merged into `dev` after
  Walid checks it.
- Postman collection added: 182 requests, 256 checks, all passing on real
  PostgreSQL and Redis. The booking flow and the same-seat race are tested for
  the first time.
- Found on the way: `/security/ip-blocks` answers 500 when Redis is off, and
  the payment request waits for the confirmation mail before it answers.

### 2026-12-16

What happened today:

- #41 merged into `dev`: all docs moved to `docs/`, comments removed from the
  backend, `dev` branch flow written down.
- #42 merged into `dev`: schema now managed by migrations (`synchronize` off),
  17 indexes for the common queries, scaffold tests fixed (13/13 passing).
- #43 open, waiting for review: helmet, CORS allow-list, Redis rate limiting,
  IP blocking and the admin API under `/security/ip-blocks`.
- #39 and #40 closed; they were replaced by #42 and #43.

First thing tomorrow:

1. Walid reviews #43 (checks need Redis running). Merge into `dev` after his OK.
2. Delete the old branches on GitHub: `feat/migrations`, `feat/security`,
   `chore/project-setup`. The merged `chore/project-structure` and
   `feature/database-migrations` can go too.
3. Start `feature/health-check` (`GET /health` for API, database and Redis),
   then `chore/docker`, then `ci/github-actions`, one small PR at a time.

## Decisions waiting for the Product Owner

1. Hosting provider (needed for the Day 2 deploy). Recommended: DigitalOcean.
2. Domain name.
3. Payment gateway: SSLCommerz sandbox account (Day 3).
4. AI chatbot provider.
5. Figma design plan.
6. Trello board setup.
