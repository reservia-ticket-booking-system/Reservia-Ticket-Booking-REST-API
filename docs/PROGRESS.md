# Progress

Live link: <https://reserviabd.com>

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
| Check of the backend for the website, 1 critical and 7 high points fixed | ✅ done | `walid` | [#48](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/48) |
| Events with up to 5000 seats | ✅ done | `walid` | [#48](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/48) |
| Website: all pages, dark mode, browser tests | ✅ done | `pronoy`, `rafsan` | [#49](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/49) to [#67](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/67) |
| Held seats cannot be blocked | ✅ done | `walid` | [#68](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/68) |

## Next parts

| Part | Who | Task | Status |
| --- | --- | --- | --- |
| 1 | Walid | Check-in opens only hours before the event | ✅ done, [#69](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/69) |
| 2 | Walid | Docker: nginx, website, API, PostgreSQL and Redis with one command | ✅ done, [#69](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/69) |
| 3 | Pronoy | CI with GitHub Actions on every PR | ✅ done, [#70](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/70) |
| 4 | Walid | Branch protection for `main`, a light one for `dev` | ✅ done, one rule for both |
| 5 | Walid | Decisions: server, domain, budget, Google Client ID | ✅ done: Azure with student credit, `reserviabd.com` |
| 6 | Walid | Server: HTTPS, firewall, a copy of the backups in another place | 🔄 server and HTTPS run, [#90](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/90). The copy of the backups is open |
| 7 | Walid | First release: `dev` into `main`, live link | ✅ done, [#92](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/92) |
| 8 | Walid | CD with a way back to the old version | 🔄 code merged, [#90](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/90), not switched on yet |
| 9 | Pronoy | Google login on the website | ✅ done, [#76](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/76) |
| 10 | Walid | Trial online with real mail, bKash and Google | 🔄 started |
| 11 | Walid | Chatbot backend, free | ✅ done, [#80](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/80) |
| 12 | Pronoy | Chat window on the website | ✅ done, [#81](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/81) |
| 13 | Walid | Kubernetes on a local cluster | ✅ done, [#73](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/73) |
| 14 | Walid | Monitoring: dashboard, logs, mail when something breaks | ✅ done, [#74](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/74) |
| 15 | Pronoy | Camera scan in all browsers | ✅ done, [#79](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/79) |
| 16 | Walid | Small backend gaps, time in mails | ✅ done, [#71](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/71) |
| 16b | Walid | Cancelling and postponing an event | ✅ done, [#75](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/75), [#77](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/77) |
| 17 | Walid | Cost estimate, security test results, README | ✅ done, [#78](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/78) |
| 18 | Rafsan, Pronoy | Test on real phones | ⏳ |
| 19 | Ema | Five small website tasks | ✅ done, [#89](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/89) |
| 20 | Walid | Mails that fail are sent again | ✅ done, [#82](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/82) |
| 21 | Walid | Backup every day, restore, mail when a backup is missing | ✅ done, [#84](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/84) |
| 22 | Walid | Privacy page | ✅ done, [#84](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/84) |
| 23 | Walid | Profile page in 3D | ✅ done, [#84](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/84) |
| 24 | Pronoy | 3D on every page, slideshow, new end of the landing page, check of the whole project | ✅ done, [#86](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/86) |
| 25 | Walid | Online payment with SSLCommerz, tickets without waiting | ✅ done, [#87](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/87) |
| 26 | Walid | Browser tests on GitHub pass again, real contact address | ✅ done, [#88](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/88) |
| 27 | Walid | Organizers apply without a login, an admin decides | ✅ done, [#93](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/93) |
| 28 | Walid | Picker for day and time, fixes after the audit | ✅ done, [#95](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/95) |
| 29 | Walid | Seat map without a login | ✅ done, [#95](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/pull/95) |
| 30 | Walid | An unpaid booking whose time is over must not lock the date, place and price of an event | 🔄 on `walid` |
| 31 | Walid | The same easy day picker everywhere: Explore, customer home and the audit log | 🔄 on `walid` |
| 32 | Walid | Clear names for the price filter, and a hint to check the end when an event moves | 🔄 on `walid` |
| 33 | Walid | Seat numbers and the aisle of a bus on the seat map (audit RSV-UX-001) | 🔄 on `walid` |
| 34 | Walid | Login limit and own key for tickets (audit RSV-AUTH-001, RSV-AUTH-002, RSV-TKT-001) | 🔄 on `walid` |
| 35 | Walid | Description and main address for search engines (audit RSV-SEO-001, RSV-SEO-002) | 🔄 on `walid` |

## Daily log

### 2026-12-28

- An audit of the live website named 16 points. Each one was checked in the code. Bookings,
  tickets and payments of other people stay closed, and one seat cannot be sold twice.
- A bus had the wrong time because it was typed wrong. The form now has a picker that makes
  this hard.
- Parts 30 to 35: booking lock, day picker, seat numbers, login limit, ticket key, search
  texts.

### 2026-12-27

- #88 and #89 merged into `dev`: the browser tests pass on GitHub again, and the first
  work of Ema.
- The domain `reserviabd.com` is bought, and the server will be on Azure.
- HTTPS and the update of the server are written and tried on a test machine, see
  [SERVER.md](SERVER.md). The real server is next.
- #90 merged into `dev` and #92 into `main`. The website is online at
  <https://reserviabd.com> with a real certificate.
- Online payment is still in test mode. The link goes only to the team and the teacher.
- An organizer could not sign up without calling an admin. Now there is a form, see
  ADR 0023.
- #93 merged into `dev` and #94 into `main`: the form for organizers is online.

### 2026-12-26

- Website and backend were tried together in a browser, from register to the gate.
  It works. Found: a ticket could be used up days before the event, and mails show
  the time in GMT. The first is fixed, the second is in part 16.
- #68 merged into `dev`: a seat that somebody holds cannot be blocked.
- Docker: the whole project runs with one command. Tried with a booking in the
  browser, a restart, a crash of the API, and a backup and restore.
- Server and hosting come later, so the parts that need no server go first.
- Five small gaps in the backend are closed, see the changelog.
- #69 and #70 merged into `dev`: check-in, Docker and the checks on every PR.
- On #70 one browser test failed once, "a used transaction ID is refused": the seat
  map did not say Live within 10 seconds. The same code passed on `dev` and 24 times
  in a row on its own. It came back once in another test, and the picture shows why:
  after the login the customer was on Home and not on the seat page. The most likely
  reason is that the login form gets the next page (`next`) a moment after it is
  shown, so a very fast login loses it. This waits for Pronoy too.
- #71 merged into `dev`. After it another browser test failed, "a seat that somebody
  else holds cannot be picked". This one is a real mistake in the website: when the
  live news comes in the same moment as the answer to a click, the own seat is shown
  as Unavailable. The cure was tried and waits for Pronoy.
- Kubernetes: the whole project runs on a local cluster. What was tried is in
  [KUBERNETES.md](KUBERNETES.md).
- Monitoring: a dashboard, all logs in one place and a mail when something breaks.
  Every part was stopped once to see the mail, see [MONITORING.md](MONITORING.md).
- #73 and #74 merged into `dev`: Kubernetes and monitoring.
- An event can be cancelled or postponed. Walid's rule: the admin cancels, an
  organizer only while nobody has booked, otherwise with a request. Cancelling an
  event with 5000 bookings takes 1 second. The buttons on the website wait for Pronoy.
- #75 merged into `dev`: cancelling and postponing in the backend. The screens for it
  follow in the next PR.
- #76 and #77 merged into `dev`: Google login, and the screens for cancelling and
  postponing. The login that lost its next page is fixed with #77.
- Security test: attacks, a scan of the website, the packages, the images and the
  Git history. Two things were fixed, see [SECURITY_TESTS.md](SECURITY_TESTS.md).
- The two browser tests for a login page without Google failed 3 times in 50 runs:
  they did not wait until the page was complete. Now they wait, and 50 runs passed.
- The costs are in [COST_ESTIMATE.md](COST_ESTIMATE.md). The root has a README.
- #78 and #79 merged into `dev`: security test, costs and README, and from Pronoy the
  camera scan in every browser and the pages for locations and seats.
- Chatbot: Walid wants it free, so it uses the free plan of Google Gemini. The backend
  is ready and tested with a stand-in for Google. A real answer was not tried yet, it
  needs the key from Walid. The chat window is part 12.
- #80 merged into `dev`: the chatbot. Walid tried it with the real key and it answers.
- All 13 kinds of mail were tried with a stand-in for the mail server. They arrive, but
  a mail was lost when the mail server was off for a moment, and an API that crashed
  after cancelling an event told nobody. Now mails wait in the database until they are
  sent, see ADR 0016.
- Online payment with SSLCommerz is written and tested with a stand-in. The real sandbox
  needs the store ID from Walid.
- #87 merged into `dev`: online payment. Walid tried it with the real sandbox.
- The browser tests on GitHub were red since #86. The computers there have no graphics
  card and drew every 3D picture with the processor. The website now notices that.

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

1. Server: decided, Azure `Standard_B2als_v2` with student credit. Other choices are in
   [COST_ESTIMATE.md](COST_ESTIMATE.md).
2. Domain name: decided, `reserviabd.com`.
3. AI chatbot: decided, Google Gemini with the free plan.
4. Trello board and project report: what the faculty wants to see.
