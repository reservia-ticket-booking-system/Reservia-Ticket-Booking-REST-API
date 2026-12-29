# Docker

One command starts the whole of Reservia: nginx, website, API, PostgreSQL and
Redis. Why it is built this way is in
[ADR 0011](decisions/0011-docker-with-nginx-as-the-only-way-in.md).

Run every command from the root of the repository. All of them work the same in
PowerShell and in a Linux or macOS terminal.

## What runs

| Service | What it does | Reachable from outside |
| --- | --- | --- |
| `caddy` | HTTPS, only on a server, see [SERVER.md](SERVER.md) | Yes, ports 80 and 443 |
| `nginx` | Takes every request and passes it to the website | Yes, port `HTTP_PORT` |
| `website` | Next.js, calls the API for the visitor | No |
| `api` | NestJS | No |
| `migrate` | Runs the migrations before the API starts, then ends | No |
| `postgres` | Database | No |
| `redis` | Limits, blocked addresses, login locks | No |
| `backup` | Saves the database and the posters every day | No |

The data lives in three volumes: `postgres-data`, `redis-data` and `uploads`
(posters).

## First start

You need Docker with Compose: Docker Desktop on Windows and macOS, Docker Engine on
Linux.

1. Copy `.env.example` in the root to `.env`. This file is not the one in
   `reservia/`, and it never goes into Git.
2. Make a value for each of `DATABASE_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET` and
   `TICKET_CODE_SECRET`. Run this four times:

   ```bash
   docker run --rm node:24-alpine node -p "require('crypto').randomBytes(32).toString('hex')"
   ```

3. Choose `SEED_ADMIN_PASSWORD`: 8 to 72 characters with a small letter, a capital
   letter, a number and a special character. Do not use `$` or `#` in this file,
   Compose reads them as something else.
4. Fill in `MAIL_*` and `BKASH_NUMBER`. Without real mail settings nobody gets the
   code for a new account. Without the number the pay page says that bKash is not
   ready.
5. Start:

   ```bash
   docker compose up -d --build
   ```

6. Open <http://localhost:8080> and log in with `SEED_ADMIN_EMAIL`.

`docker compose ps` must show `healthy` for six services. `migrate` is finished
and shows up only with `docker compose ps -a`, as `Exited (0)`.

If port 8080 is taken, change `HTTP_PORT` and the port in `SITE_URL`, then start
again with `--build`.

`127.0.0.1` in `HTTP_PORT` means that only this computer can open the website. To try it
from a phone in the same Wi-Fi, set `HTTP_PORT=8080` and the address of the computer in
`SITE_URL`. Never do that on a server, there everybody goes through HTTPS.

### Demo data

Only for trying things out, the passwords are public:

```bash
docker compose run --rm -e NODE_ENV=development -v ./reservia/scripts:/app/scripts:ro api node scripts/seed-demo.mjs
```

A ticket opens the gate only `CHECK_IN_OPENS_HOURS` before the start. To show a
check-in, make an event that starts within that time.

## Every day

| Task | Command |
| --- | --- |
| Start | `docker compose up -d` |
| Stop, the data stays | `docker compose down` |
| State of the services | `docker compose ps` |
| Follow the log | `docker compose logs -f api` |
| Restart one service | `docker compose restart api` |

`docker compose down --volumes` deletes the database and the posters for good.

For a dashboard and a mail when something breaks see [MONITORING.md](MONITORING.md).

## Update

1. Make a backup: `docker compose run --rm backup now`
2. Get the new code: `git pull`.
3. Build and start:

   ```bash
   docker compose up -d --build
   ```

The migrations run by themselves. If one fails, the new API does not start:
`docker compose logs migrate` says why.

- `SITE_URL` is built into the website. After changing it, start with `--build`.
- After changing anything else in `.env`, `docker compose up -d` is enough.
- `DATABASE_USERNAME`, `DATABASE_PASSWORD` and `DATABASE_NAME` count only when the
  database is made. Changing them later in `.env` alone locks the API out.
- After changing `nginx/default.conf` run `docker compose restart nginx`.
- Newer versions of PostgreSQL 16, Redis and nginx come with
  `docker compose pull --ignore-buildable`, a newer Node.js for the API and the
  website with `docker compose build --pull`. Do both once a month, then
  `docker compose up -d`. Old images collect known holes.

## Backup

The service `backup` saves the database and the posters every day at 03:00. If the
machine was off at that time, it does it at the next start. If a backup fails, it tries
again after 10 minutes. Why it works this way is in
[ADR 0017](decisions/0017-a-backup-every-day.md).

Every backup is a folder in `backups/`, named after its date and time. It holds personal
data and is not in Git: never send it to anybody.

| Task | Command |
| --- | --- |
| Make one now | `docker compose run --rm backup now` |
| Show all | `docker compose run --rm backup list` |
| See if it works | `docker compose logs backup` |

| Name in `.env` | What it does | Default |
| --- | --- | --- |
| `BACKUP_TIME` | Time of the day, in `APP_TIMEZONE` | `03:00` |
| `BACKUP_KEEP` | How many days stay. The newest 7 stay even if they are older | `7` |
| `BACKUP_FOLDER` | Where the backups are | `./backups` |

**Copy the folder to another place from time to time.** If the disk of the machine
breaks, the backups on it are gone too.

Keep a copy of `.env` too, in a safe place. With another `JWT_SECRET` everybody is
logged out. With another `TICKET_CODE_SECRET` customers must open their ticket once more.

## Restore

This replaces what is in the database now and brings the posters back. Services that
are not running must be started once before, so that there is a database.

```bash
docker compose stop api
```
```bash
docker compose run --rm restore newest
```
```bash
docker compose up -d
```

Instead of `newest` write the name of a backup, for example `2026-12-26_03-00-00`.
Visitors see an error while the API is stopped.

- **Before anything changes, the state of now is saved too.** To undo a restore, restore
  that backup. If the database is so broken that saving it fails, nothing is changed.
  Write `without-copy` after the name to go on anyway.
- **It is all or nothing.** If the restore fails in the middle, the database stays as it
  was.
- **An older backup is fine.** The last command brings the database up to date.
- **On another machine** put `.env` and the folder of the backup in place, run
  `docker compose up -d` and then the three commands.

### What was tried

On 2026-12-26 with 87 bookings, 166 tickets and a poster, comparing every row and every
file before and after:

| What was done | Result |
| --- | --- |
| Database and posters deleted, then restore | Everything the same, 1 second |
| Backup of a restored database, restored again | Everything the same |
| Backup file cut off in the middle | Refused, nothing changed |
| Restore while the API runs | Refused, nothing changed |
| Backup from before the last migration | Works, the migration ran after it |
| Database off, or disk full, during a backup | No half backup stays, the old ones stay |

## Good to know

- **Login needs HTTPS or `localhost`.** The login cookies are marked as secure, so a
  browser drops them on a plain `http://` address of a server. How to get HTTPS is in
  [SERVER.md](SERVER.md).
- **Docker Desktop hides the address of the visitor.** On Windows and macOS all
  visitors look like one, so they share the limits. On a Linux server the API sees
  the real address.
- **Swagger is closed**, and the API cannot be opened from outside. Use the
  development setup in [backend/README.md](backend/README.md) for that.
- **The subnet `172.30.10.0/24` is fixed**, because the API must know the address of
  the website (`IP_ALLOWLIST`). If another network on the machine has it, change it
  in the three places in `docker-compose.yml`.
- **The subnet `172.30.20.0/24` is fixed too**, because nginx must know the address of
  Caddy. It is in two places in `docker-compose.yml` and two in `nginx/default.conf`.

## When something does not start

| What you see | Why |
| --- | --- |
| `required variable ... is missing a value` | That value is empty in `.env` |
| `port is already allocated` | Another program has the port, change `HTTP_PORT` |
| `api` restarts again and again | `docker compose logs api` names the wrong value in `.env` |
| `password authentication failed` | The database was made with another password, see Update |
| `Pool overlaps with other one` | The subnet is taken, see above |
