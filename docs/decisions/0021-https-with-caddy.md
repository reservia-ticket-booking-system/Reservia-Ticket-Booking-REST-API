# 0021: HTTPS with Caddy in front of nginx

Date: 2026-12-27 · Status: proposed, accepted when it is merged into `dev`

## Context

The login cookies need HTTPS (ADR 0011), and until now there was none. The website gets
its own server and the domain `reserviabd.com`.

| Choice | For | Against |
| --- | --- | --- |
| Caddy in front of nginx | Gets and renews the certificate by itself, five lines | One more service |
| nginx with certbot | No second web server | A second tool, a timer, a reload after each renewal |
| Cloudflare in front | Also hides the server | One more account, reads all traffic |

## Decision

- **Caddy takes ports 80 and 443** and passes everything to nginx. nginx keeps its job, so
  Kubernetes and the laptop work as before.
- **It is a profile of Docker Compose.** Without `COMPOSE_PROFILES=https` nothing changes.
- **Caddy has a fixed address in the network**, and nginx believes the visitor address only
  when it comes from there. Without this all visitors would look like one, share the
  limits and be blocked together.
- **Caddy runs as root inside its container**, with every right taken away except opening
  the two ports. Its image has no other user. This is the one exception to ADR 0011.
- **The certificate is in a volume.** A new start does not ask for a new one, because the
  certificate authority allows only a few per week.

## Consequences

- The network `edge` has the fixed subnet `172.30.20.0/24`. If it is taken, change it in
  `docker-compose.yml` and the address in `nginx/default.conf`.
- `docker compose down --volumes` deletes the certificate too.
