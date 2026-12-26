# 0011: Docker with nginx as the only way in

Date: 2026-12-26 · Status: accepted by Walid

## Context

Reservia has five parts that must run together on a laptop and later on a server.
The API trusts the visitor address that the website sends, so nobody may reach the
API past the website (ADR 0009).

## Decision

- **One `docker-compose.yml`** in the root starts everything. Each project has its
  own `Dockerfile`.
- **Only nginx has a port.** Three networks keep the rest apart: nginx sees only the
  website, the website sees only the API, and the database and Redis have no way to
  the internet.
- **nginx overwrites `X-Forwarded-For`** with the address of the connection. What a
  visitor writes there is thrown away. The API counts one proxy
  (`TRUST_PROXY=1`) and knows the fixed address of the website, for pages that are
  built without a visitor.
- **nginx does not collect answers first.** The live seat map and pages that come in
  parts go straight through. The website compresses its answers itself.
- **Migrations are a service of their own** that must finish before the API starts.
  With `DATABASE_MIGRATIONS_RUN` two copies of the API could run them together.
- **Nothing runs as root**, and every service drops the extra rights of a container.
- **PostgreSQL uses the Debian image**, not Alpine. It is larger, but Alpine sorts
  names in another way than our development databases.
- **The website is built as `standalone`** when `STANDALONE=true`, so its image has
  only the packages it needs. `pnpm build` and `pnpm start` work as before.
- **Missing passwords stop the start.** The example file leaves them empty, so
  nobody runs with a password that is public.

## Consequences

- `SITE_URL` is part of the website image. Another address needs a new build.
- A new folder or file in the root of `reservia/` reaches the image only after it is
  added to `reservia/.dockerignore`, which lists what may go in.
- Login over plain `http://` works only on `localhost`.
- HTTPS came later with Caddy in front of nginx (ADR 0021), the backup with ADR 0017.
