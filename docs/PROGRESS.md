# Progress

Live link: _not deployed yet_ (first deploy planned for Day 2).

Status: ✅ done (merged into `dev`) · 🔄 in progress / PR open · ⏳ next

## Day 1 – setup and backend hardening

| Task | Status | Branch | PR |
| --- | --- | --- | --- |
| Project setup docs (guide, brief, ADR 0001, changelog) | ✅ done | `chore/project-setup` | [#38](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/38) |
| Repository structure: docs in `docs/`, code-only backend, `dev` branch flow | ✅ done | `chore/project-structure` | [#41](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/41) |
| Migrations (synchronize off) + database indexes | ✅ done | `feature/database-migrations` | [#42](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/42) |
| Security: helmet, CORS, Redis rate limit and IP blocking | ✅ done | `feature/security-hardening` | [#43](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/43) |
| Password reset, dashboard stats, health check, demo data, e2e tests | ✅ done | `walid` | [#44](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/44) |
| Email code, Google login, bKash by transaction ID, shorter routes | ✅ done | `walid` | [#44](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/44) |
| Event description and poster, own profile | ✅ done | `walid` | [#45](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/45) |
| Refresh cookie, real logout, lock after wrong passwords | ✅ done | `walid` | [#45](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/45) |
| Price filter, sorting, free seats, chart data, payment search | ✅ done | `walid` | [#46](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/46) |
| Close Swagger on live, replace the mail package | ✅ done | `walid` | [#47](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/47) |
| Live seat map, bKash messages, changing ticket code | ✅ done | `walid` | [#47](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/47) |
| Test with 500 users at the same time, fixes from it | ✅ done | `walid` | [#47](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/47) |
| Check of the backend for the website, 1 critical and 7 high points fixed | 🔄 waiting for review | `walid` | – |
| Events with up to 5000 seats | 🔄 waiting for review | `walid` | – |
| Dockerfile + docker-compose (api, postgres, redis, nginx) | ⏳ next | `chore/docker` | – |
| GitHub Actions CI (lint, test, build, migration check, Docker build) | ⏳ next | `ci/github-actions` | – |

## Day 2 onwards

See the plan in [LAUNCH_BRIEF.md](LAUNCH_BRIEF.md). Rows are added here as
work starts.

## Daily log

### 2026-12-25

- A test with 500 users found a serious mistake: the API stopped when many people
  clicked in the same moment. Fixed, and a test with 30 buyers guards it.
- 260 seats for 500 people: all sold, none twice. Numbers are in
  [backend/README.md](backend/README.md).
- #47 merged into `dev`.
- The backend was checked from the side of the website: 1 critical, 7 high, 13
  medium and 8 low points. The critical and high ones are fixed on `walid` and wait
  for Walid's check. The others come next.
- Still open: real mail, a real Google account and real bKash messages were not
  tried yet.

### 2026-12-24

- #44, #45 and #46 merged into `dev`. #44 brought #43 with it.
- Work goes to `walid` first, then into `dev` after Walid checks it.
- Backend work before the frontend is finished on `walid`: see the changelog.
- Payments go to a personal bKash number for now and an admin confirms them. A
  merchant account comes later.
- Engineering choices are shown to Walid with their pros and cons before the code
  is written. Posters stay in a folder on the server (his choice).
- GitHub Actions waits until Walid is ready for it.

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
3. Google OAuth Client ID and the bKash number for `.env`.
4. AI chatbot provider.
5. Figma design plan.
6. Trello board setup.
