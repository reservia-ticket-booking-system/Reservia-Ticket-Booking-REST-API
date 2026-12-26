# 0013: Monitoring with Prometheus, Loki and Grafana

Date: 2026-12-26 · Status: proposed, accepted when Walid merges it

## Context

Nobody notices today when the API is down, and logs are only on the machine, one
service at a time. The site will run on one small server. Services that cost money
or need an account are not wanted now.

## Decision

- **Prometheus, Loki and Grafana**, free and on our own machine. A hosted service
  such as Grafana Cloud would need an account and gets our logs.
- **Grafana sends the alerts.** Alertmanager would be one more service for the same
  mail. Grafana also takes the mail password from `.env`, so it is in no file.
- **Off by default**, as the Compose profile `monitoring`. For work on the code it is
  not needed, and it takes about 420 MB.
- **The numbers of the API have their own port** (`METRICS_PORT`, 9100 in Docker).
  They are not a page of the API, so they cannot be opened through the website by
  mistake. Without `METRICS_PORT` the port stays closed.
- **Routes, not addresses.** `/resources/:id` is one line, not one per event.
  Unknown addresses count together as `other`, so a stranger cannot fill the memory
  with made-up ones.
- **Logs are read through `docker-api`**, which only allows reading. Whoever has the
  socket of Docker itself owns the machine.
- **The API writes JSON logs on the live site.** An error with several lines stays
  one entry and the level can be searched.

## Consequences

- `docker compose logs api` shows JSON on the live site. The dashboard shows it as
  normal text.
- Every monitoring service has a memory limit, so it cannot take the memory away
  from the site.
- `docker-api` can also read the settings of the containers. Only `alloy` reaches it.
