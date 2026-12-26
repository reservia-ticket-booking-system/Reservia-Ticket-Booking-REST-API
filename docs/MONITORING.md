# Monitoring

Shows whether Reservia works, keeps the logs in one place and sends a mail when
something breaks. It runs next to the services in [DOCKER.md](DOCKER.md) and is off
until you switch it on. Why it is built this way is in
[ADR 0013](decisions/0013-monitoring-with-grafana.md).

## Switch it on

1. In the `.env` of the root set:

   | Name | Value |
   | --- | --- |
   | `COMPOSE_PROFILES` | `monitoring` |
   | `GRAFANA_PASSWORD` | A new password, without `$` and `#` |
   | `GRAFANA_PORT` | `3002`, or another free port |
   | `ALERT_EMAIL` | Who gets the alerts. Empty means `SEED_ADMIN_EMAIL` |

   The mails go out with the same `MAIL_*` settings as the mails of the API.

2. Start:

   ```bash
   docker compose up -d --build
   ```

3. Open <http://localhost:3002>, log in as `admin` with `GRAFANA_PASSWORD` and choose
   **Dashboards**, **Reservia**, **Reservia**.

Grafana opens only on the machine itself. To see it on a server from your own PC,
make a tunnel and open the same address:

```bash
ssh -L 3002:localhost:3002 user@server
```

`GRAFANA_PASSWORD` counts only at the first start. Later change it in Grafana.

To switch it off, stop everything with `docker compose down`, empty
`COMPOSE_PROFILES` and start again.

## What runs

| Service | What it does | Memory at most |
| --- | --- | --- |
| `prometheus` | Collects the numbers, keeps them 15 days | 256 MB |
| `blackbox` | Opens the website and `/health` every 15 seconds | 64 MB |
| `alloy` | Collects the logs of all services | 256 MB |
| `docker-api` | Lets `alloy` read from Docker and nothing else | 64 MB |
| `loki` | Keeps the logs 14 days | 384 MB |
| `grafana` | Dashboard and alerts | 512 MB |

Together they used about 420 MB in the test.

## Alerts

| Alert | When | What to do first |
| --- | --- | --- |
| Website is down | No answer for 1 minute | `docker compose ps`, then the log of `nginx` and `website` |
| API is down | API or database gives no answer for 1 minute | `docker compose logs api postgres` |
| Many errors | Over 5 % of the answers are errors for 2 minutes | "Warnings and errors" on the dashboard |
| Redis is down | 5 minutes | `docker compose restart redis` |
| API is slow | 1 of 20 requests over 1 second for 10 minutes | "Slowest routes" on the dashboard |
| Mails are not sent | More than 2 failures in 15 minutes | `MAIL_*` in `.env`, then the mail provider. Mails wait up to 3 days, codes do not |
| Backup is missing | The backup of the day is still not there 3 hours later, or the service `backup` is off | `docker compose logs backup`, then the free space on the disk |

A mail comes when it breaks and another one when it works again. While it stays
broken, there is a reminder every 4 hours.

## Files

| File | What is in it |
| --- | --- |
| `monitoring/prometheus.yml` | Where the numbers come from |
| `monitoring/blackbox.yml` | When a page counts as working |
| `monitoring/alloy.alloy`, `monitoring/loki.yml` | Logs |
| `monitoring/grafana/alerting/` | Alerts and who gets them |
| `monitoring/grafana/dashboards/reservia.json` | Dashboard |

Dashboard and alerts come from these files, so changes are made there and not in
Grafana. After a change run `docker compose restart` with the name of the service.

## What was tried

On 2026-12-26 with Docker on Linux and a mail server only for the test:

| What was broken | Mail after |
| --- | --- |
| API stopped | 86 seconds |
| Database stopped, with visitors | 101 seconds, "Many errors" after about 3 minutes |
| nginx stopped | 115 seconds |
| Redis stopped | 5 minutes and 24 seconds |
| Mail server stopped, 4 people register | 31 seconds |

"Backup is missing" was tried with a waiting time of one minute instead of three hours:
the mail came, and the alert ended after the next good backup.

"API is slow" was not triggered. Docker Desktop on Windows was not tried.

## Good to know

- **If the whole machine is off, no mail comes**, because the monitoring is off too.
  Only a service outside can see that. It belongs to the server part.
- **If the mail provider is down, the alert cannot go out either.** It is still
  visible in Grafana under Alerting.
- **Logs hold personal data**, for example the email address when a mail fails.
  That is why they are deleted after 14 days and Grafana needs a login.
- **The live seat map is not in the times**, because it stays open for minutes.
- **The Kubernetes version has no monitoring.**
