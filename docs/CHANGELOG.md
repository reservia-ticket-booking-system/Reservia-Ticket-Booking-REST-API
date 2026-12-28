# Changelog

All notable changes to Reservia are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Newest changes go under **Unreleased** until a release is tagged.

## [Unreleased]

### Every public page has its own text in Google

- Every public page has its own description. Before, many pages showed the one of the home
  page.
- Every public page names its main address, so a filtered list or a login link with extra
  parts does not count as another page.

### Nobody can lock you out of your account

- Many wrong passwords from other people no longer stop the owner from logging in. Only
  the addresses that typed a wrong password have to wait.
- Wrong passwords are counted when Redis is down too, and IPv6 users cannot get around the
  limit with new addresses.
- The audit log shows when somebody tried too many passwords for an account.
- Tickets can have their own key, `TICKET_CODE_SECRET`. Without it everything works as
  before.

### Seats and days that are easy to pick

- Every seat on the map shows its number. A seat of a small hall or a bus shows the full
  name, like "A3". A bus has an aisle in the middle.
- On a phone the chosen seats, the price and "Continue" stay at the bottom of the screen.
- Explore, the customer home and the audit log use the same calendar as the event form.
- The price filter says "Price from" and "Price up to".
- When the start of an event moves, a hint asks to check the end too.

### A booking that nobody paid does not lock the event

- When the time of an unpaid booking is over, the organizer can change the date, the place
  and the price of the event again. Before, one such booking locked them for ever.
- Somebody who sends a bKash payment after the seats are gone reads that at once, and that
  the money comes back. The transaction ID is still saved, so that the admin finds the
  payment.
- `HTTP_PORT` without an address opens the website only for the computer itself. Everybody
  else goes through HTTPS.

### Seat map without a login

- Everybody can look at the live seat map of an event. The login comes only when somebody
  taps a seat, and after it they are back on the same map.

### Picking a day and a time, and fixes after an audit

- The forms for a new event and for a new date have their own picker: first the day in a
  calendar, then hour, minute and AM or PM. Days that are over cannot be picked. The form
  says how long the event takes and asks again when it takes a day or more.
- The page of an event and of a booking show the day of the end when it is another day.
- On a phone the button “Book seats” is always on the screen, and the assistant does not
  cover it.
- The search also finds the organizer, and it does not matter how the apostrophe is typed.
- A city that is written in two ways is only once in the filter.
- A password can have up to 72 characters instead of 20.
- The scan page and the FAQ say that the name is checked when somebody comes in with the
  ticket number only.

### Become an organizer

- “For organizers” opens the new page `/sell` with a short form. It needs no login: a code
  confirms the email, all admins get a mail, and one of them says yes or no under
  “Organizer requests”.
- A yes makes an organizer account with the name of the organization and sends a link to
  choose the password. A no sends the reason, and they can apply again.
- Customer accounts stay customer accounts. Only visitors see the way to apply: in the menu,
  in a band on the landing page and under the register form.
- A new organizer first sees two steps, a location and an event, in place of empty numbers.
- New: `POST /organizer-requests`, `/confirm` and `/resend-code`, `GET /organizer-requests`,
  `PATCH /organizer-requests/:id/approve` and `/reject`, and the table `organizer_requests`.
- The FAQ and the assistant say how to sell tickets. The privacy page names the new data.
  The reasons are in ADR 0023.

### Ready for the server

- HTTPS: Caddy gets and renews the certificate by itself. It starts only with
  `COMPOSE_PROFILES=https`. New in the `.env` of the root: `SITE_DOMAIN`.
- nginx sees the real address of a visitor behind Caddy, so the limits count every visitor
  apart. The network `edge` has the fixed subnet `172.30.20.0/24`.
- `deploy/deploy.sh` updates the server: backup, build, start, check, and back to the
  version before when something does not work.
- GitHub can start the update after a merge into `main`. Off until it is set up.
- How to set up the server is in [SERVER.md](SERVER.md), the reasons are in ADR 0021 and
  0022.

### Search engines, FAQ and About page

- `robots.txt` and `sitemap.xml` for search engines.
- Two more answers on the FAQ page, and the four steps of a booking on the About page.

### Fixed after online payment

- A device without a graphics card now really sees pictures and icons in place of 3D. Chrome
  and Edge drew the 3D slowly with the processor, which also made the browser tests on
  GitHub run out of time.
- The contact and privacy pages show the real address `reservia.tickets@gmail.com`.
- Two quick clicks on an arrow of the slideshow move two events, the second one was lost.
- The browser tests that draw in 3D run one at a time after the others. The phone test of the
  assistant uses its own event, the demo event fell out of the 40 events the assistant knows.

### Online payment

- Customers can pay online with SSLCommerz: card, bKash, Nagad or bank. The tickets come at
  once, no admin has to confirm. Off until `SSLCOMMERZ_STORE_ID` and
  `SSLCOMMERZ_STORE_PASSWORD` are set, and in test mode until `SSLCOMMERZ_URL` is changed.
- New: `POST /payments/online`, `POST /payments/online/check`, `online` in
  `GET /payments/methods`, the payment method `sslcommerz` and the table `online_payments`.
  Run the migrations.
- A payment that came too late, twice, or after cancelling waits under "Refund due", and the
  customer gets a mail.
- Texts about refunds say "the way you paid" and no longer only "bKash number".
- How to set it up is in [backend/README.md](backend/README.md), the reasons are in ADR 0020.

### 3D on every page and a slideshow for customers

- The home page of a customer shows the coming and the popular events as a 3D slideshow.
  "Coming soon" moves by itself and has a pause button. Both can be dragged, and the
  arrows work with the keyboard.
- Event cards, the event page, the help pages, login, "not found" and empty lists show a 3D
  object in place of a flat icon. The numbers on the dashboards roll in, and the organizer
  sees the share of sold seats as a small 3D hall. See ADR 0019.
- The last section of the landing page is a moving field of 3D seats around one orange
  seat. The rest of the landing page did not change.
- The Next.js badge in the corner is gone.

### Fixed after a check of the whole project

Website:

- After saving an event, the form showed the old location, and the next save moved the
  event back to it. The role of a user in the admin form had the same mistake.
- A lost connection while sending a form replaced the page and deleted what was typed. Now
  a message shows and the text stays, also in the payment form.
- "Scan tickets" could open on a cancelled event.
- The sold tickets of an event came from the statistics, which can be a minute old and leave
  out old events. Now they come with the event.
- A long description with line breaks was refused although the counter said it fits.
- The seat map could not be reached with the keyboard after deleting a seat.
- A typed password was still there after leaving the page and coming back.
- On a small laptop names broke in the middle of a word on the profile page and on the
  card of the next event.

Backend:

- A Redis server that does not answer made every request wait. Now it waits one second.
- Two requests that delete the same seat at the same moment lowered the capacity twice.
- A visitor who was refused by the assistant still used up a question of the day.
- `city` reads `%`, `_` and `\` as normal letters, and an unreadable date gives 400, not 500.
- The audit log leaves out every password, token and code, also when the path is written in
  capital letters.

### Ticket on the landing page

- The ticket beside "Every seat, a story." is there on every screen. Below 1280 px it was
  hidden. Now the title and the ticket get smaller together.

### Profile page in 3D

- The profile page shows a 3D pass with the name and the role, three keys, a lock and two
  devices. The lock opens when somebody goes to the password form, and the screens go dark
  at the log out buttons. It is the same page for customer, organizer and admin.
- It uses `three` and `gsap` like the 3D hall on the landing page. See ADR 0018.
- It works in dark mode, on a phone, without WebGL and with less motion. Five new browser
  tests are in `reservia-frontend/tests/profile.spec.ts`.

### Privacy page

- `/privacy` says which data we save, who sees it and how long it stays. Links are in the
  footer, the menu of the help pages and the form for a new account.
- The help address is now in one place, `reservia-frontend/src/lib/help-address.ts`. It
  was still an example then.

### Backup

- The new service `backup` saves the database and the posters every day at 03:00 in the
  folder `backups/`. See ADR 0017.
- `docker compose run --rm restore newest` brings a backup back. It saves the state of
  now first, and it changes everything or nothing.
- The monitoring sends a mail when the backup of the day is missing.
- New env variables in the root: `BACKUP_TIME` (03:00), `BACKUP_KEEP` (7),
  `BACKUP_FOLDER` (`./backups`).

### Mails that fail are sent again

- Mails wait in the new table `queued_mails` until the mail server takes them. A crash
  or a mail server that is off for a while loses none. See ADR 0016.
- **After pulling, run `npm run migration:run`** for development. Docker does it itself.
- Codes and reset links are tried again for 45 seconds and are never stored.
- New env variable: `MAIL_PER_SECOND` (5).

### Chatbot

- `POST /chat` answers questions about events, the rules and the own bookings, in
  Bangla or English. It is free and off until `CHAT_API_KEY` is set. See ADR 0015.
- It only reads. It cannot book, pay or cancel.
- New env variables: `CHAT_API_KEY`, `CHAT_API_URL`, `CHAT_MODEL`, `CHAT_DAILY_LIMIT`,
  `CHAT_DAILY_LIMIT_PER_PERSON`.
- The chat window on the website comes in the next step.

### Security test, costs and README

- The results of the security test are in [SECURITY_TESTS.md](SECURITY_TESTS.md).
- nginx comes from the official image, still without root. The image before was not
  renewed for two months and had known holes. After a pull start with
  `docker compose up -d --build`.
- The images of the API and the website have no `npm` any more. Nothing needs it
  there, and it had 23 known holes.
- The unused package `@nestjs/mau` and the script `npm run deploy` are gone, and
  `npm audit` finds nothing.
- What it costs to run Reservia is in [COST_ESTIMATE.md](COST_ESTIMATE.md).
- The root has a README with the start for Docker and for development.

### Cancelling and postponing an event

- The admin can cancel any event. All bookings and tickets are cancelled, the refunds
  are listed and everybody gets a mail with the reason.
- An organizer can cancel the own event while nobody has booked. With bookings the
  organizer postpones it or sends a cancel request to the admin.
- A postponed event keeps its tickets, and customers may cancel until the new start.
- Website: “Edit” of an event has a panel to move it, cancel it or ask the admin. The
  admin sees open requests on the dashboard and answers them there. Customers see the
  new date or the reason on the event, the booking and the ticket.
- The date turns like a calendar page and a cancelled ticket tears apart. Both are
  plain CSS, and both stand still when the device asks for less motion.
- Whoever sent money before the event was cancelled can still report the transaction
  ID and gets it back.
- Fixed on the way: whoever logged in before the page was ready landed on the start page
  and not on the page they came from.
- New columns in `resources`: run the migrations. The routes are in
  [backend/README.md](backend/README.md), the reasons are in ADR 0014.

### Monitoring

- `COMPOSE_PROFILES=monitoring` starts a dashboard, the logs of all services in one
  place and mails when something breaks. How to use it is in
  [MONITORING.md](MONITORING.md), the reasons are in ADR 0013.
- New env variable `METRICS_PORT` for the numbers of the API. Empty means off.
- With `NODE_ENV=production` the API writes its logs as JSON.

### Kubernetes

- `kubectl apply -k k8s` runs the whole project on a local cluster, with two copies
  of the API. How to start and update is in [KUBERNETES.md](KUBERNETES.md), the
  reasons are in ADR 0012.
- `IP_ALLOWLIST` also takes ranges such as `10.244.0.0/16`. A wrong entry stops the
  API at the start.

### Small gaps in the backend

- `PATCH /seats` blocks, opens or marks many seats of an event at once.
- `GET /resources/my` and `GET /resources/all` have `ticketsSold`.
- `search` in the event lists also finds the place and the city.
- `GET /tickets/me?time=upcoming|past`.
- Mails show the time of the event in `APP_TIMEZONE`. Before it was GMT.

### Docker

- `docker compose up -d --build` starts nginx, the website, the API, PostgreSQL and
  Redis. Only nginx can be reached from outside. How to start, update and back up is
  in [DOCKER.md](DOCKER.md), the reasons are in ADR 0011.

### Changed for the website (see ADR 0009)

- Amounts and prices are numbers in every answer, `800` instead of `"800.00"`.
- `GET /resources` shows only events that are on sale and have not started.
- An answer has only the fields the page needs. Customers no longer get the email
  and phone number of the organizer, and `deletedAt` is gone everywhere.
- An old or broken token is `401` on open pages too. Before, the visitor silently
  became a stranger and their own seats looked taken.
- Request limits count by account for people who are logged in, by IP for others.
  New env variable `RATE_LIMIT_MAX_REQUESTS_PER_IP` (300). Only the login and code
  routes lead to an automatic block.

### Added for the website

- An event can have up to 5000 seats, before 260. Rows go on with `AA` after `Z`.
  See ADR 0010.
- Every error has a `code` that does not change and `fields` for forms.
- Swagger describes the answer and the errors of every route.
- `GET /resources/all` for the admin, and the filters `isAvailable` and `time` for
  the own events.
- `GET /resources/:id` has `availableSeats` and the name of the organizer.
- Booking lists have seat numbers, the time left and the last payment. Bookings,
  tickets, payments and holds have the place of the event.

### Fixed

- A ticket could be checked in days before the event and was used up by mistake.
  Now check-in by code and by hand opens `CHECK_IN_OPENS_HOURS` (new, default 6)
  before the start. Earlier the answer is `409` with `CHECK_IN_NOT_OPEN`.
- An organizer could block a seat while a customer was holding it or paying for
  it. Now the answer is `409` with `SEAT_HELD` until the hold is over.
- Visitors of the website could block each other: they all share its address.
- `Retry-After` was missing under that name when the login limit was reached.
- The whole API stopped answering when 10 or more people held seats, booked or
  paid in the same moment. Each request kept its database connection and waited
  for a second one.
- `GET /bookings?status=pending` also gave bookings whose time was over. The
  filter now follows the state that is shown. A booking counts as expired as soon
  as one of its seats is lost, like the payment always did.
- Releasing a hold in the same moment as booking it could free a booked seat.
- Unexpected errors came back as `400 Failed to ...` and were not in the log. Now
  they are `500` and logged. Values that are too large or not readable are `400`,
  a busy database is `503`.
- A wrong current password in `PATCH /auth/change-password` is `400`, not `401`.
  `401` means the login is over.

### Changed

- The seat map needs one query instead of four, about twice as fast.
- Mails share up to five connections to the mail server. When the API stops, it
  first sends the mails it has started (at most 8 seconds).
- New env variable `DATABASE_POOL_SIZE` (default 10).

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
