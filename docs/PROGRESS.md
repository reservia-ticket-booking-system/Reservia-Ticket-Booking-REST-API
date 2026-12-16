# Progress

Live link: _not deployed yet_ (first deploy planned for Day 2).

Status: ✅ done (merged) · 🔄 in progress / PR open · ⏳ next

## Day 1 – setup and backend hardening

| Task | Status | Branch | PR |
| --- | --- | --- | --- |
| Project setup docs (CLAUDE.md, brief, ADR 0001, changelog) | ✅ done | `chore/project-setup` | [#38](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/38) |
| A. Migrations (synchronize off) + database indexes | 🔄 PR open | `feat/migrations` | [#39](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/39) |
| B. Security: helmet, CORS, Redis rate limit and IP blocking | 🔄 PR open | `feat/security` | [#40](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/40) |
| C. Dockerfile + docker-compose (api, postgres, redis, nginx) | ⏳ next | `chore/docker` | – |
| D. GitHub Actions CI (lint, test, build, migration check, Docker build) | ⏳ next | `ci/github-actions` | – |

## Day 2 onwards

See the plan in [LAUNCH_BRIEF.md](LAUNCH_BRIEF.md). Rows are added here as
work starts.

## Blocked / waiting for the Product Owner

- Hosting provider (needed for the Day 2 deploy).
- Payment gateway sandbox account (Day 3).
