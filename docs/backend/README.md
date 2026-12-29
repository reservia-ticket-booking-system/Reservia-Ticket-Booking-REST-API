<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Database migrations

The schema is managed only by TypeORM migrations in
`src/database/migrations/`. `synchronize` is off, so changing an entity does
nothing until a migration is added (see ADR 0003).

```bash
# apply pending migrations (uses .env)
$ npm run migration:run

# list migrations and whether they ran
$ npm run migration:show

# undo the last migration
$ npm run migration:revert

# after changing an entity: generate a migration from the difference
$ npm run migration:generate -- src/database/migrations/AddSomething

# fail if the entities and the migrations disagree (used in CI)
$ npm run migration:check

# production/Docker: run the compiled migrations from dist/
$ npm run build && npm run migration:run:prod
```

Set `DATABASE_MIGRATIONS_RUN=true` to apply pending migrations when the app
starts instead of running them by hand.

**Old local databases** that were created by `synchronize: true` already have
the tables, so the first migration fails with "relation already exists". There
is no production data yet: drop and recreate the local database, then run
`npm run migration:run`.

To run the whole project in containers see [DOCKER.md](../DOCKER.md).

## Security: rate limiting and IP blocking

Redis is needed for rate limiting and IP blocking (`REDIS_HOST`,
`REDIS_PORT`). If Redis is not running the API still works, without limits,
and logs a warning. Details and defaults: ADR 0004.

- Somebody who is logged in: `RATE_LIMIT_MAX_REQUESTS` (100) for each account.
  Everybody else: `RATE_LIMIT_MAX_REQUESTS_PER_IP` (300) for each IP. Both count
  per route and per `RATE_LIMIT_TTL_SECONDS`.
- Login, register, code and password routes: `RATE_LIMIT_AUTH_*` (10), always by
  IP.
- Over the limit the API answers `429` with a `Retry-After` header.
- An IP that goes over the limit of the login and code routes
  `IP_BLOCK_AFTER_VIOLATIONS` times within `IP_BLOCK_WINDOW_MINUTES` is blocked for
  `IP_BLOCK_MINUTES` and gets `403` on every route. Reading pages never leads to a
  block. `IP_ALLOWLIST` IPs are never limited or blocked. It takes addresses and
  ranges, `10.0.0.1,10.244.0.0/16`.
- Admin endpoints (Swagger tag `security`):
  `GET /security/ip-blocks`, `POST /security/ip-blocks`
  (`{ "ip": "203.0.113.7", "minutes": 60, "reason": "..." }`, leave out
  `minutes` to block until removed), `DELETE /security/ip-blocks/:ip`.
- `CORS_ORIGINS`: comma-separated browser origins allowed to call the API.
- Behind nginx set `TRUST_PROXY=1`, otherwise every client looks like the
  proxy's IP.

### Website in front of the API

When the website server calls the API for its visitors, all calls come from one
address. Without these settings all visitors share one limit:

1. The website sends the address of the visitor along: `X-Forwarded-For`.
2. The API runs with `TRUST_PROXY=1` (the number of proxies in front of it).
3. `IP_ALLOWLIST` has the address of the website server, for pages it builds
   without a visitor. If step 1 is forgotten, this switches the limits off for
   everybody.
4. The API cannot be reached from outside without going through the website or
   nginx. Otherwise anybody can write a false address in the header.

## Metrics and logs

- `METRICS_PORT` opens a second port with numbers for Prometheus: requests, errors
  and times by route, database connections and memory. Empty means off. The port has
  no login, so it must never be reachable from outside.
- With `NODE_ENV=production` every log entry is one line of JSON, otherwise it is
  coloured text.
- The dashboard is in [MONITORING.md](../MONITORING.md).

## Answers

```json
{ "success": true, "message": "OK", "data": {}, "meta": {} }
```

- `meta` (`page`, `limit`, `total`, `totalPages`) is there for lists with pages.
- Every route is described in `/api/docs`, so the website can make its types from
  `/api/docs-json`.
- Amounts and prices are numbers: `800`. Show them with two decimals yourself.
- The fields of an answer are listed in `src/<module>/responses`. A new column is
  not sent until it is added there.
- Routes that only change something answer with `data: null` and a `message`.

## Errors

```json
{
  "success": false,
  "statusCode": 409,
  "error": "Conflict",
  "code": "SEAT_HELD",
  "message": "Seat A1 is already held",
  "fields": [],
  "path": "/holds",
  "requestId": "...",
  "timestamp": "..."
}
```

- Decide with `code`, never with `message`: the sentence can change. The list is
  in `src/common/enums/error-code.enum.ts` and in Swagger as `ErrorCode`.
- `fields` is for forms: `[{ "field": "email", "messages": ["..."] }]`. It is
  filled for `INVALID_VALUES` and for rules that belong to one field, such as
  `EMAIL_TAKEN`.
- An error without its own code has the name of the status, such as `NOT_FOUND`.
- `401` also comes on open pages when an old token is sent along. Get a new one
  with `POST /auth/refresh` and try once more. Without a token open pages stay
  open.

## Login, refresh and logout

- `POST /auth/login`, `/auth/verify-email` and `/auth/google` give an
  `accessToken` (15 minutes) and set the cookie `reservia_refresh`.
- `POST /auth/refresh` (no body) gives a new `accessToken`. The frontend calls
  it when the page opens and when a request answers `401`. If it also answers
  `401`, show the login page.
- Browser calls to `/auth/*` need `credentials: 'include'`, or the cookie is not
  sent. Keep the access token in memory, not in `localStorage`.
- `POST /auth/logout` ends this login, `POST /auth/logout-all` ends all logins of
  the user. The access token stops working at once.
- A password change or reset ends every login too.
- Wrong passwords: `LOGIN_TRIES_PER_IP` for one account from one IP, then
  `LOGIN_TRIES_PER_ACCOUNT` from all IPs together. After that login answers `429`
  with `Retry-After` for `LOGIN_LOCK_MINUTES` to every IP that typed a wrong one. An
  IP without a wrong password still gets one try, so nobody can lock out the owner.
  IPv6 addresses count per `/64` network. `IP_ALLOWLIST` does not change this.
- Without Redis the server counts wrong passwords in its own memory. Reaching the
  account limit is in the audit log, under the user.
- Settings: `JWT_EXPIRES_IN`, `SESSION_DAYS`, `ADMIN_SESSION_DAYS`,
  `LOGIN_TRIES_PER_IP`, `LOGIN_TRIES_PER_ACCOUNT`, `LOGIN_LOCK_MINUTES`. See ADR
  0006.

## Email code and Google login

- `POST /auth/register` creates the account and mails a 6-digit code. Login
  answers `403` until the code is entered.
- `POST /auth/verify-email` `{ "email", "code" }` opens the account and returns
  the access token. A code works for `EMAIL_CODE_MINUTES` and stops after 5
  wrong tries.
- `POST /auth/resend-code` `{ "email" }`, once a minute, same answer for every
  email.
- Accounts made by an admin and the demo accounts need no code. Accounts from
  before this change count as verified.
- With `NODE_ENV=development` the code is printed in the terminal when the mail
  could not be sent.
- `POST /auth/google` `{ "idToken" }` logs in with Google and needs
  `GOOGLE_CLIENT_ID`. It answers `503` while that is empty. A Google account has
  no password until the user sets one with forgot password.

## bKash payment

1. `GET /payments/methods` gives the number, `Send Money` or `Payment`, and how
   long the check can take. The customer sends the exact amount.
2. `POST /payments/bkash` `{ "bookingId", "transactionId", "senderNumber" }`.
   The booking goes to `review` and the seats are kept for
   `PAYMENT_REVIEW_HOURS`, but not past the start of the event.
3. The admin opens `GET /payments?status=pending` and compares it with bKash.
   - `PATCH /payments/:id/confirm` issues the tickets.
   - Quicker: paste the messages from bKash, see below.
   - `PATCH /payments/:id/reject` `{ "reason" }` for a wrong transaction ID. The
     customer can send it again.
   - `PATCH /payments/:id/reject` `{ "reason", "moneyReceived": true }` when the
     money came but the booking cannot go on. The payment becomes `refund_due`.
4. Cancelling a paid bKash booking also gives `refund_due`. After sending the
   money back: `PATCH /payments/:id/refunded`.

`seatsHeld: false` in the answer of step 2 means that the hold had run out and
the seats were already gone, so the money probably has to go back.

Settings: `BKASH_NUMBER` (empty switches it off), `BKASH_ACCOUNT_TYPE`
(`personal` or `merchant`), `PAYMENT_REVIEW_HOURS`, `PAYMENT_ALERT_EMAIL` (gets a
mail for every new payment), `MOCK_PAYMENTS` (`POST /payments`, off in production
unless set to `true`). See ADR 0005.

### Paste the bKash messages

`POST /payments/bkash/match` `{ "messages": "..." }` (admin) takes one or up to 50
messages copied from the phone. A payment is confirmed when the transaction ID,
the amount and the sender number are all the same. The answer has one line for
every message with a `result`:

| result | What it means | What to do |
| --- | --- | --- |
| `confirmed` | Tickets are issued | Nothing |
| `already_checked` | Confirmed or rejected before | Nothing |
| `not_found` | The customer has not sent this transaction ID yet | Paste it again later |
| `amount_differs` | Another amount came in | Check by hand |
| `sender_differs` | The money came from another number | Check by hand |
| `not_confirmed` | For example the seats are gone, `message` says why | Reject with `moneyReceived` |
| `unreadable` | Not a message about received money | Check by hand |

**Copy only messages whose sender is `bKash`.** Anyone can send a normal SMS that
looks the same. The text is not stored, because it also has the balance.

## Online payment with SSLCommerz

The customer pays on the page of SSLCommerz and gets the tickets at once. Switched off
while `SSLCOMMERZ_STORE_ID` or `SSLCOMMERZ_STORE_PASSWORD` is empty.

### Set it up

1. Register a test shop at <https://developer.sslcommerz.com/registration/>. The store ID
   and the store password come from there.
2. Write them into `.env` as `SSLCOMMERZ_STORE_ID=` and `SSLCOMMERZ_STORE_PASSWORD=`. For
   Docker it is the `.env` in the root, for development `reservia/.env`.
3. Run `npm run migration:run` and start the API again.

The store password never goes into Git, a chat or a screenshot. `FRONTEND_URL` must be the
real address of the website, because SSLCommerz sends the customer back there.

For real money use the store ID, the password and `https://securepay.sslcommerz.com` as
`SSLCOMMERZ_URL`. **With the sandbox everybody gets tickets for test money**, so do not
sell real events with it.

### How it works

1. `POST /payments/online` `{ "bookingId" }` answers `{ "url" }`. Send the customer there.
   The first try gives the seats their full time again.
2. SSLCommerz sends the customer to
   `/api/payments/online/:transactionId/success`, `fail` or `cancel` on the website, and its
   own message to `ipn`.
3. The website calls `POST /payments/online/check` `{ "transactionId", "validationId" }`. The
   backend asks SSLCommerz and answers `{ "bookingId", "isPaid" }`.
4. When nobody comes back, the backend asks by itself for a day.

| What came | Payment | Booking |
| --- | --- | --- |
| The right amount, seats still free | `completed` | `confirmed`, tickets are made |
| Marked as risky, or another amount | `pending` | `review`, an admin decides |
| Too late, somebody else has a seat | `refund_due` | `cancelled` |
| Twice, or after cancelling | `refund_due` | stays as it is |

Refund in the SSLCommerz panel first, then `PATCH /payments/:id/refunded`.

| Code | Status | Meaning |
| --- | --- | --- |
| `ONLINE_PAYMENT_OFF` | 503 | No store ID or password is set |
| `ONLINE_PAYMENT_NOT_STARTED` | 503 | SSLCommerz refused or did not answer, the reason is in the log |

See ADR 0020.

## Chatbot

Free, with the free plan of Google Gemini. Switched off while `CHAT_API_KEY` is empty.

### Make the key

1. Open <https://aistudio.google.com/apikey> and log in with a Google account.
2. Create an API key. **Do not switch on billing**, then it can never cost anything.
3. Write it into `.env` as `CHAT_API_KEY=` and start the API again. For Docker it is
   the `.env` in the root, for development `reservia/.env`.

The key never goes into Git, a chat or a screenshot.

### Use it

- `GET /chat` gives `{ "isOn" }`. Show the chat window only when it is `true`.
- `POST /chat` works with and without a login:

```json
{
  "messages": [
    { "author": "user", "text": "Is there a bus to Sylhet?" },
    { "author": "assistant", "text": "Yes, on 28 December." },
    { "author": "user", "text": "How much is it?" }
  ]
}
```

- The answer is `{ "text", "questionsLeft" }`. It takes a few seconds, 20 at most.
- The server keeps no talk. The website sends the last messages each time: up to 10,
  the last one from the user, a question up to 500 characters.
- Show `text` as plain text, never as HTML.

| Code | Status | Meaning |
| --- | --- | --- |
| `CHAT_OFF` | 503 | No key is set |
| `CHAT_BUSY` | 503 | The provider or Redis did not answer, try again in a minute |
| `CHAT_LIMIT` | 429 | This person has asked enough for today |
| `CHAT_USED_UP` | 503 | The questions for today are used up. Logging in can help, see below |

### Limits

| Setting | Default | Meaning |
| --- | --- | --- |
| `CHAT_DAILY_LIMIT` | 400 | Questions a day for the whole website |
| `CHAT_DAILY_LIMIT_PER_PERSON` | 20 | For one account, or one address without a login |

Visitors without a login can use only half of the daily questions, so the other half is
left for customers. The day starts at 06:00 in Bangladesh (00:00 UTC).

### Another provider

Every provider with an OpenAI-style `chat/completions` address works. Change
`CHAT_API_URL`, `CHAT_MODEL` and the key, the code stays the same.

| Provider | `CHAT_API_URL` |
| --- | --- |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` |
| Groq | `https://api.groq.com/openai/v1` |
| Ollama on the own PC | `http://localhost:11434/v1`, any text as key |

See ADR 0015.

## Mails

| Mail | What happens when it cannot be sent |
| --- | --- |
| Ticket, cancelled, new date, payment, cancel or organizer request and its answer, welcome | Waits in `queued_mails` and is tried again for 3 days |
| Code, reset link, too many wrong passwords | Tried again for 45 seconds, then the person asks for a new one |

- A mail is written into the table in the same step as the change it is about. So a
  cancelled event always has its mails, and a change that fails has none.
- The API looks into the table every 2 seconds and deletes a mail once it is sent.
- **Mail server off, wrong login or limit reached:** everything waits. One mail is tried
  after 30 seconds, then less often, at most every 10 minutes. When it goes through, the
  rest follows.
- **Only one address has a problem:** that mail is tried after 1, 5, 15, 30 and then
  every 60 minutes. The others are not held up. An address that does not exist is given
  up at once.
- `MAIL_PER_SECOND` (5) keeps us below the limits of the mail provider. 5000 mails take
  about 17 minutes.
- In rare cases a mail comes twice: when the API crashes right after sending it.

What is still waiting:

```sql
SELECT to_address, subject, attempts, next_try_at FROM queued_mails ORDER BY id;
```

See ADR 0016.

## Live seat map

`GET /resources/:id/seat-map/live` is a stream (server-sent events), open for
everybody like the seat map:

```js
const live = new EventSource(`${API}/resources/${id}/seat-map/live`);
live.addEventListener('all', (e) => showAll(JSON.parse(e.data).seats));
live.addEventListener('changed', (e) => update(JSON.parse(e.data).seats));
```

- `all` comes first, and again after a reconnect. `changed` has only the seats
  that changed. Both have `{ "seats": [{ "id", "availability" }] }`.
- `availability` is `Available`, `Unavailable` or `Blocked`. The stream does not
  know who is watching: a seat you hold yourself is `Unavailable` here, so keep
  your own holds from `POST /holds` or `GET /resources/:id/seat-map`.
- A change shows within about a second. The browser connects again by itself.
- One address can have 100 streams open, after that `429`. Call `live.close()`
  when the page closes.
- Behind nginx keep `proxy_read_timeout` above 30 seconds (the default is 60).

## Ticket code (QR) and check-in

- `GET /tickets/:id/code-key` (the owner) gives `ticketNumber`, `key`,
  `stepSeconds` (30) and `serverTime`. The website makes the QR from it and needs
  no internet after that:
  1. `step = floor(time in seconds / 30)`. Use `serverTime` to correct a phone
     clock that is wrong.
  2. `mark` = the first 16 bytes of HMAC-SHA256 of `<ticketNumber>.<step>` with
     `key` (used as plain text), in base64url without `=`.
  3. The QR text is `RSV1.<ticketNumber>.<step>.<mark>`. Draw it again when `step`
     changes.
- `POST /tickets/scan` `{ "resourceId", "code" }` (organizer of the event, or an
  admin) checks the ticket in and gives the seat number and the name.
  - `400`: not a Reservia code.
  - `409`: already used (with the time), a ticket for another event, an old
    code such as a screenshot, or `CHECK_IN_NOT_OPEN` when it is too early.
- A code works for 30 to 60 seconds after it was made. It cannot be printed.
- `PATCH /tickets/:id/use` checks a ticket in by hand when a phone is dead. Look
  the ticket up with its number and ask for a name first. The audit log has
  `method`: `code` or `by hand`.
- Both ways work from `CHECK_IN_OPENS_HOURS` (6) before the start, for admins too.
  To show a check-in in a demo, make an event that starts within that time or set
  the variable higher.
- The keys come from `TICKET_CODE_SECRET`, or from `JWT_SECRET` when it is empty. When
  that changes, customers must open their ticket once more.

See ADR 0008 for all three.

## Size of an event

- `capacity` is 1 to 5000, `seatsPerRow` 1 to 50 (10 when it is left out), at most
  702 rows.
- Rows are `A` to `Z`, then `AA`, `AB` and so on. The seat map comes in that order.
  Sorting `rowLetter` as text in the website puts `AA` before `B`: keep the order of
  the answer.
- A map of 5000 seats is 557 KB. Switch on gzip in nginx and draw it in parts. See
  ADR 0010.

## Event list and payment search

- `GET /resources` shows events that are on sale and have not started. The page of
  another event, `GET /resources/:id`, still opens.
- `GET /resources/my` (organizer) and `GET /resources/all` (admin) show everything.
  Both also take `isAvailable=true|false` and `time=upcoming|past`, and give
  `ticketsSold` for every event.
- `search` looks in the name of the event, the name of the place, the city and the name of
  the organizer. Apostrophes do not matter: `coxs` finds “Cox's”.
- All three take `minPrice`, `maxPrice` and `sort`: `soonest` (default), `newest`,
  `price_low`, `price_high`, `popular` (most tickets sold).
- Every event has `availableSeats` (not blocked, not sold and not held by anybody
  right now) and the name of the organizer, in the lists and on its page.
- `GET /payments?search=` (admin) finds a part of a transaction ID or of the
  bKash number, at least 3 characters. It works together with `status`.
- `GET /tickets/me` takes `time=upcoming|past` too. An event that is running now
  counts as upcoming.

## Changing many seats

`PATCH /seats` changes up to 5000 seats of one event in one request:

```json
{ "resourceId": 7, "seatIds": [101, 102, 103], "status": "blocked" }
```

`status` (`available` or `blocked`), `isAccessible` or both. All seats change or
none: if a customer holds one of them, the answer is `409` with `SEAT_HELD` and the
message names the seats.

## Booking list

Every row of `GET /bookings/me` and `GET /bookings` has what a card needs, so the
website does not have to open each booking:

- `seatNumbers`: `["A1", "A2"]`.
- `expiresAt` and `remainingSeconds` while the booking is `pending` or `review`,
  otherwise `null`. Use `remainingSeconds` for the clock, a phone can be wrong.
- `lastPayment`: `id`, `paymentMethod`, `status` and the `note` of the admin, for
  example why a payment was rejected.

## Event description and poster

- `description` is plain text, up to 3000 characters. It comes with
  `GET /resources/:id` only, so the lists stay small. Send `null` to clear it.
- `PUT /resources/:id/poster`, `multipart/form-data`, one file in the field
  `poster`: JPG, PNG or WebP, up to 5 MB. The owner or an admin can do it.
- The picture is turned the right way up, made smaller than 1600 px, saved as
  WebP and loses its hidden data (such as the place where a photo was taken).
- `posterUrl` in the event is a path like `/uploads/posters/<name>.webp`. Put
  the API address in front of it. A new poster always gets a new name, so
  browsers may keep the file for a year.
- `DELETE /resources/:id/poster` removes it.
- Files live in `UPLOAD_DIR` (default `uploads`). The folder is not in git. On a
  server it needs a volume and a backup like the database.

## Cancelling and postponing an event

| Request | Who | What it does |
| --- | --- | --- |
| `PATCH /resources/:id/cancel` `{ "reason" }` | Admin, organizer | Cancels the event for good |
| `PATCH /resources/:id/postpone` `{ "startsAt", "endsAt", "reason" }` | Admin, organizer | Moves the event to a later date |
| `PATCH /resources/:id/cancel-request` `{ "reason" }` | Organizer | Stops the sales and asks the admin |
| `DELETE /resources/:id/cancel-request` | Organizer | Takes the request back |
| `PATCH /resources/:id/cancel-request/reject` `{ "reason" }` | Admin | Says no, the organizer gets a mail |

- `reason` has 5 to 200 characters. Customers read it in the mail.
- An organizer can only change the own events, and cancels one directly only while it
  has no live booking, no payment to check and no refund to send. Otherwise the
  answer is `409` with `CANCEL_NEEDS_ADMIN`.
- To say yes to a request, the admin uses `cancel`. The open requests are in
  `GET /resources/all?cancelRequested=true` with `cancelRequestReason`. A mail goes to
  `PAYMENT_ALERT_EMAIL`.
- After a request is taken back or rejected the sales stay off. The organizer switches
  them on with `isAvailable`.
- The organizer can cancel, postpone and ask until the start, the admin can cancel
  until the end.

What `cancel` does:

| Booking | After it |
| --- | --- |
| Paid by bKash | `cancelled`, payment `refund_due`. Send the money, then `PATCH /payments/:id/refunded` |
| Free, or paid with the test payment | `cancelled`, payment `refunded` |
| Not paid yet | `cancelled`. If the money was already sent, the customer can still send the transaction ID |
| Payment is being checked | Stays in `review`. `confirm` answers `SEATS_LOST`, use `reject` with `moneyReceived` |

All tickets are cancelled, also used ones. A cancelled event cannot be changed or
opened again. `GET /resources/:id`, bookings and tickets have `cancelledAt`,
`cancelReason` and `postponedAt`, so the website can show it.

After `postpone` all tickets are valid for the new date, also those that were already
scanned. Whoever booked before the change can cancel until the new start and gets
everything back. See ADR 0014.

## Becoming an organizer

| Request | Who | What it does |
| --- | --- | --- |
| `POST /organizer-requests` `{ "organizationName", "email", "phoneNumber", "description" }` | Everybody | Saves the request and sends a code to the email |
| `POST /organizer-requests/confirm` `{ "email", "code" }` | Everybody | The request is open now, every active admin gets a mail |
| `POST /organizer-requests/resend-code` `{ "email" }` | Everybody | Sends a new code, at most one a minute |
| `GET /organizer-requests?status=pending` | Admin | All confirmed requests, newest first, in pages |
| `PATCH /organizer-requests/:id/approve` | Admin | Makes the organizer account, the mail has a link to choose a password |
| `PATCH /organizer-requests/:id/reject` `{ "reason" }` | Admin | Says no, the reason comes by mail |

- `description` has 10 to 1000 characters, `reason` 5 to 200.
- Before the code the same email can send the form again, to correct a mistake.
- The code works for `EMAIL_CODE_MINUTES` and for 5 wrong tries. A request without the code
  is deleted after a day.
- The link for the password works once, for 7 days. After that `POST /auth/forgot-password`
  sends a new one.
- After `reject` they can apply again.

| Code | When |
| --- | --- |
| `EMAIL_TAKEN` | The email already has an account |
| `WRONG_EMAIL_CODE` | The code is wrong or too old |
| `ORGANIZER_REQUEST_OPEN` | A request with this email is already waiting |
| `ORGANIZER_REQUEST_ANSWERED` | Another admin was faster |

See ADR 0023.

## Own profile

`PATCH /auth/me` `{ "name", "phoneNumber" }`, both optional. `null` clears the
phone number. Email and role cannot be changed here.

## Password reset

- `POST /auth/forgot-password` `{ "email" }` always gives the same answer, so
  nobody can find out which emails are registered. One mail per minute per user.
- The mail links to `FRONTEND_URL/reset-password?token=...`. The link works
  once, for `PASSWORD_RESET_MINUTES`. Only a hash of the token is stored.
- `POST /auth/reset-password` `{ "token", "newPassword" }`.
- After a reset or a password change the older tokens of that user stop working.
- With `NODE_ENV=development` the link is printed in the terminal when the mail
  could not be sent.

## Dashboard numbers

- `GET /stats/admin?days=14`, `GET /stats/organizer?days=14`, `GET /stats/me`.
- `busyHours`: confirmed bookings by `weekday` (1 is Monday, 7 is Sunday) and
  `hour` (0 to 23). Hours without a booking are left out.
- `priceVsSales`: one dot for each event of the last `days` or later, at most
  200, with `price`, `capacity` and `ticketsSold`. For a scatter chart.
- Admin and organizer numbers are up to `STATS_CACHE_SECONDS` old (60). See ADR
  0007.
- Revenue counts completed payments only, refunds are left out. Days follow
  `APP_TIMEZONE`.

## API documentation page

`/api/docs` is open on a laptop and closed with `NODE_ENV=production`. To show it
on the live site for a while, set `SWAGGER_ENABLED=true` and restart.

## Health check

`GET /health`: `ok`, `degraded` when Redis is down, `503` when the database is
down.

## Many people at the same time

Measured on 25 December 2026 with the production build, one API process,
PostgreSQL, Redis and the 500 test users all on the same 4-core machine. Reading
means one request every second or so per person.

| Test | Result |
| --- | --- |
| 500 people log in at once | 7 s for all, no error. Checking a password is slow on purpose |
| 500 people look around for 15 s | 493 requests a second, 95 % answered within 50 ms |
| 500 people with the live seat map open | A change arrives within 1 second |
| 500 people want the same 260 seats, everybody pays twice | 260 seats sold in 14 s, none twice, one payment per booking |
| Holding a seat during that rush | Half within 0.65 s, 95 % within 3.1 s |
| Memory | At most 465 MB |

The same with one event of 5000 seats and five of 260:

| Test | Result |
| --- | --- |
| 500 people look around for 15 s | 442 requests a second, half answered within 0.1 s, 95 % within 0.7 s |
| 500 people open the big seat map in the same moment | Half have it after 3.1 s, all after 6.3 s |
| 500 people want the same 260 seats of it | 260 seats sold in 16 s, none twice |
| Memory | At most 715 MB |

Rules that keep it working:

- A transaction must not ask for a second database connection. Read the answer
  after `release()`, or use the manager of the transaction.
- `DATABASE_POOL_SIZE` is per API process. All processes together must stay below
  `max_connections` of PostgreSQL (100 by default).
- The API stops cleanly on `SIGTERM`: live streams close, started mails go out.
  Mails that are still waiting go out after the next start.

## Demo data

`npm run seed:demo` adds 8 events, 6 customers and their bookings. Log in as
`organizer@reservia.test` or `customer1@reservia.test` with `Demo@1234`. It does
nothing when the data is already there and refuses to run in production.

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests, need PostgreSQL and Redis
$ npm run test:e2e
```

The e2e tests use their own database, `<DATABASE_NAME>_test`. It is dropped and
created again on every run. The normal database is not touched.

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

To add it to this project, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It installs `@nestjs/observe`, wires it into `AppModule` and `main.ts`, and writes the app key and secret into `.env`, which every `nest start` script (`start`, `start:dev`, `start:debug`) then loads. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand:

```bash
$ npm install @nestjs/observe
```

Then follow the [setup guide](https://docs.nestjs.com/observability/sdk) - it takes a single import and an app key.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
