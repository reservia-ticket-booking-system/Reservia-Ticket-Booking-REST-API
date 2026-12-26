# 0004. HTTP security, Redis rate limiting and IP blocking

- **Status:** Accepted, points 3 and 4 changed by [ADR 0009](0009-answers-errors-and-limits-for-the-website.md)
- **Date:** 2026-12-17
- **Deciders:** M. Jahan Walid (Product Owner), tech lead

## Context

The API had no security headers, no CORS policy, no limit on how often a
client may call it, and no way to shut out an abusive client. Login and
register could be brute-forced. The faculty asks for rate limiting and IP
blocking with Redis. The API will run behind nginx (and later Kubernetes),
possibly with more than one replica, so limits must be shared between
instances and must see the real client IP.

## Decision

1. **helmet** sets the standard security headers (CSP, HSTS,
   X-Frame-Options, no X-Powered-By). The CSP allows inline styles and
   `data:` images so Swagger UI at `/api/docs` keeps working.
2. **CORS** allows only the origins in `CORS_ORIGINS` (comma-separated).
3. **Rate limiting** uses `@nestjs/throttler` (official NestJS package) with
   our own Redis storage (`RedisThrottlerStorage`, one Lua script per hit, so
   counts are atomic and shared across replicas). The community Redis
   storage package does not support NestJS 12 yet, so we wrote the ~60-line
   adapter ourselves.
   - `default`: `RATE_LIMIT_MAX_REQUESTS` per `RATE_LIMIT_TTL_SECONDS` per IP
     (100/60 s) on every route.
   - `auth`: a stricter `RATE_LIMIT_AUTH_MAX_REQUESTS` (10/60 s) on login,
     register and change-password, marked with `@StrictRateLimit()`.
4. **IP blocking** in Redis (`ipblock:<ip>` keys):
   - automatic: an IP that hits a rate limit `IP_BLOCK_AFTER_VIOLATIONS`
     times (5) within `IP_BLOCK_WINDOW_MINUTES` (10) is blocked for
     `IP_BLOCK_MINUTES` (15);
   - manual: admins use `GET/POST /security/ip-blocks` and
     `DELETE /security/ip-blocks/:ip` (with or without expiry);
   - a middleware rejects blocked IPs with 403 before any routing;
   - `IP_ALLOWLIST` IPs are never limited or blocked.
5. **Real client IP:** `TRUST_PROXY` (number of proxies, 1 behind nginx)
   sets Express `trust proxy`, so `req.ip` comes from `X-Forwarded-For`.
   The audit log now records the real IP too.
6. **Fail open:** if Redis is down, requests are served without rate limits
   or block checks and a warning is logged. Availability of the booking site
   matters more than a few minutes without limits.
7. `ioredis` is pinned to v5 because TypeORM 1.x declares an optional peer
   dependency on `ioredis@^5`.

## Consequences

- Redis becomes part of every environment (docker-compose and Kubernetes
  will run it).
- Limits are per IP. Many users behind one NAT share a limit; the defaults
  are generous for that reason and can be tuned by env.
- An admin who gets their own IP blocked can be unblocked by another admin,
  through Redis, or by listing the office IP in `IP_ALLOWLIST`.
- Blocks live in Redis only; they are lost if Redis is wiped. That is
  acceptable for temporary abuse blocks.
