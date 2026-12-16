# Progress

Live link: _not deployed yet_ (first deploy planned for Day 2).

Status: ✅ done (merged into `dev`) · 🔄 in progress / PR open · ⏳ next

## Day 1 – setup and backend hardening

| Task | Status | Branch | PR |
| --- | --- | --- | --- |
| Project setup docs (guide, brief, ADR 0001, changelog) | ✅ done | `chore/project-setup` | [#38](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/38) |
| Repository structure: docs in `docs/`, code-only backend, `dev` branch flow | ✅ done | `chore/project-structure` | [#41](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/41) |
| Migrations (synchronize off) + database indexes | 🔄 PR open | `feature/database-migrations` | [#42](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/42) |
| Security: helmet, CORS, Redis rate limit and IP blocking | 🔄 PR open | `feature/security-hardening` | [#43](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/43) |
| Health check endpoint | ⏳ next | `feature/health-check` | – |
| Dockerfile + docker-compose (api, postgres, redis, nginx) | ⏳ next | `chore/docker` | – |
| GitHub Actions CI (lint, test, build, migration check, Docker build) | ⏳ next | `ci/github-actions` | – |

## Day 2 onwards

See the plan in [LAUNCH_BRIEF.md](LAUNCH_BRIEF.md). Rows are added here as
work starts.

## Blocked / waiting for the Product Owner

- Hosting provider (needed for the Day 2 deploy).
- Payment gateway sandbox account (Day 3).
