# Reservia

Tickets for concerts, films, buses and seminars in Bangladesh. A customer picks the
seats on a live map, pays with bKash and gets a ticket with a QR code. An organizer
makes events and scans tickets at the gate. An admin runs everything.

[![CI](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API/actions/workflows/ci.yml)

## What it can do

**Customer**

- Register with a code by mail, or log in with Google
- Search and filter events, see free seats change live
- Hold up to 4 seats for 15 minutes, pay with bKash and send the transaction ID
- Ticket with a QR code that keeps changing, so a screenshot does not open the gate
- Cancel a booking, get a mail when an event is moved or cancelled

**Organizer**

- Events with up to 5000 seats, poster, places and prices
- Own bookings, income and charts
- Scan tickets at the gate
- Postpone an event, cancel it, or ask the admin to cancel it

**Admin**

- Dashboard with charts
- Users, events, bookings, payments and refunds
- Blocked addresses and a log of every important action

## Built with

| Part | Tools |
| --- | --- |
| Website | Next.js 16, React 19, Tailwind CSS 4 |
| API | NestJS 12, TypeORM, PostgreSQL 16 |
| Limits, blocked addresses, login locks | Redis 8 |
| Running it | Docker Compose with nginx, or Kubernetes |
| Watching it | Prometheus, Loki, Grafana |
| Checks on every pull request | GitHub Actions, Vitest, Playwright |

```mermaid
flowchart LR
  visitor([Visitor]) --> nginx --> website[Website] --> api[API]
  api --> postgres[(PostgreSQL)]
  api --> redis[(Redis)]
```

Only nginx can be reached from outside.

## Start with Docker

You need Docker with Compose. Run everything from this folder.

1. Copy `.env.example` to `.env`.
2. Fill in `DATABASE_PASSWORD`, `REDIS_PASSWORD` and `JWT_SECRET`, each with its own
   long random value:

   ```bash
   docker run --rm node:24-alpine node -p "require('crypto').randomBytes(32).toString('hex')"
   ```

3. Choose `SEED_ADMIN_PASSWORD`: 8 to 20 characters with a small letter, a capital
   letter, a number and a special character, but no `$` and no `#`.
4. For real mails fill in `MAIL_*`, for payments `BKASH_NUMBER`.
5. Start:

   ```bash
   docker compose up -d --build
   ```

6. Open <http://localhost:8080> and log in with `SEED_ADMIN_EMAIL`.

Demo events and people, only for trying things out:

```bash
docker compose run --rm -e NODE_ENV=development -v ./reservia/scripts:/app/scripts:ro api node scripts/seed-demo.mjs
```

| Demo login | Password |
| --- | --- |
| `customer1@reservia.test` | `Demo@1234` |
| `organizer@reservia.test` | `Demo@1234` |

## Start for development

You need Node.js 24, pnpm, PostgreSQL 16 and Redis.

1. Copy `reservia/.env.example` to `reservia/.env`. Fill in the database and a long
   random `JWT_SECRET`. Make an empty database with the name from `DATABASE_NAME`.
2. API on <http://localhost:3000>, its routes on <http://localhost:3000/api/docs>:

   ```bash
   cd reservia
   npm install
   npm run migration:run
   npm run seed:demo
   npm run start:dev
   ```

3. Copy `reservia-frontend/.env.example` to `reservia-frontend/.env.local`. Website
   on <http://localhost:3001>, in a second terminal:

   ```bash
   cd reservia-frontend
   pnpm install
   pnpm dev
   ```

## Tests

| Where | Command | What |
| --- | --- | --- |
| `reservia` | `npm run lint` | Code rules |
| `reservia` | `npm test` | Single parts of the API |
| `reservia` | `npm run test:e2e` | The whole API with a real database and Redis |
| `reservia` | `npm run migration:check` | Database and code agree |
| `reservia-frontend` | `pnpm check` | Code rules, types and build |
| `reservia-frontend` | `pnpm test` | The website in a real browser |

GitHub runs all of them on every pull request and also starts the project with
Docker.

## Folders

| Folder | What is in it |
| --- | --- |
| `reservia` | API |
| `reservia-frontend` | Website |
| `nginx` | Settings of the way in |
| `k8s` | The same project for Kubernetes |
| `monitoring` | Dashboard, logs and alerts |
| `.github` | Checks on every pull request |

## Team

- M. Jahan Walid, product owner and API
- Pronoy Rahman, website
- Rafsan Zaman, website
