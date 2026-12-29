# Server

How Reservia gets online: one Linux server, Docker, HTTPS and updates by GitHub. Read
[DOCKER.md](DOCKER.md) first, everything there works the same on the server. The reasons
are in [ADR 0021](decisions/0021-https-with-caddy.md) and
[ADR 0022](decisions/0022-updates-by-github.md).

`user@server` stands for the user name and the address of the server.

## 1. Make the server

| Setting | Value |
| --- | --- |
| System | Ubuntu Server 24.04 LTS |
| Size | 2 cores and 4 GB, on Azure `Standard_B2als_v2` |
| Login | SSH key, no password |
| Open ports | 22, 80 and 443 (TCP). 443 (UDP) too if you want HTTP/3 |

Give it a fixed (static) IP address. Do not open any other port.

## 2. Point the domain to it

At the seller of the domain make two records and remove other `A`, `AAAA` or `CNAME`
records of the same names:

| Type | Name | Value |
| --- | --- | --- |
| A | `@` | IP address of the server |
| A | `www` | IP address of the server |

Wait until both names show this address before the first start, otherwise no certificate
can be made:

```bash
nslookup reserviabd.com
```

## 3. Prepare the server

Log in with `ssh user@server` and install Docker:

```bash
curl -fsSL https://get.docker.com | sudo sh
```
```bash
sudo usermod -aG docker $USER
```

Add 2 GB of swap, so that building the images does not run out of memory:

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
```
```bash
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

Log out and in again, then get the code:

```bash
git clone https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API.git ~/reservia
```
```bash
cd ~/reservia
```

## 4. Settings

```bash
cp .env.example .env && chmod 600 .env
```

Fill in the long passwords by machine:

```bash
for name in DATABASE_PASSWORD REDIS_PASSWORD JWT_SECRET TICKET_CODE_SECRET GRAFANA_PASSWORD; do sed -i "s/^$name=.*/$name=$(openssl rand -hex 32)/" .env; done
```

Then open the file with `nano .env` and set the rest. Never take over a password that was
used on a laptop or sent in a chat.

| Name | Value |
| --- | --- |
| `SITE_URL` | `https://reserviabd.com` |
| `SITE_DOMAIN` | `reserviabd.com` |
| `HTTP_PORT` | `127.0.0.1:8080`, so that nobody gets past HTTPS |
| `COMPOSE_PROFILES` | `https`, or `https,monitoring` with the dashboard |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | The first admin, 8 to 72 characters, no `$` or `#` |
| `MAIL_*` | A real mail account, port 587 |
| `BKASH_NUMBER`, `PAYMENT_ALERT_EMAIL` | Where money and messages go |
| `SSLCOMMERZ_*` | The store. With the sandbox address everybody gets tickets for test money |
| `GOOGLE_CLIENT_ID` | Add `https://reserviabd.com` to its JavaScript origins at Google |
| `CHAT_API_KEY` | Key for the assistant |

**Many people in one room** share one address, for example on the Wi-Fi of a university.
Only 10 of them can log in or register within a minute. For such a day add these lines and
take them out afterwards:

```text
RATE_LIMIT_AUTH_MAX_REQUESTS=60
RATE_LIMIT_MAX_REQUESTS_PER_IP=1500
LOGIN_TRIES_PER_IP=30
```

## 5. Start

```bash
bash deploy/deploy.sh
```

The first time takes several minutes. At the end it says `Running:` and the number of the
version. Then open the website, log in as admin and make the first event. The demo data
cannot be loaded here on purpose.

If the browser warns about the certificate, look at `docker compose logs caddy`. The usual
reasons are a domain that does not point to the server yet, or a closed port 80 or 443.

## 6. Updates by GitHub

After every merge into `main` GitHub runs the checks, and only when they pass it updates
the server. This is off until the following is done once.

1. On the server make a key that can do nothing but start the update:

   ```bash
   ssh-keygen -t ed25519 -N "" -C deploy -f ~/deploy-key
   ```
   ```bash
   echo "command=\"bash $HOME/reservia/deploy/deploy.sh\",restrict $(cat ~/deploy-key.pub)" >> ~/.ssh/authorized_keys
   ```

2. On GitHub open **Settings**, **Environments**, make one called `production` and allow
   only the branch `main`. Add three secrets to it:

   | Secret | Value |
   | --- | --- |
   | `SERVER` | `user@server` |
   | `SERVER_KEY` | Everything `cat ~/deploy-key` shows |
   | `SERVER_IDENTITY` | The line `ssh-keyscan -t ed25519 ADDRESS` shows, run on your own PC |

3. Delete the key from the server: `rm ~/deploy-key ~/deploy-key.pub`
4. Under **Settings**, **Secrets and variables**, **Actions**, **Variables** make
   `DEPLOY_ON` with the value `true`.

What an update does: it makes a backup, builds the new version while the old one runs,
switches over and opens the website. The switch takes the website offline for a short
moment.

## 7. Back to an old version

- **By itself:** if the new version does not start or the website does not open, the
  server goes back to the one before. The run on GitHub is red then.
- **By hand:** on GitHub open **Actions**, **Deploy**, **Run workflow** and give the full
  number of a commit in `main`. Or on the server:

  ```bash
  bash deploy/deploy.sh FULL_NUMBER_OF_THE_COMMIT
  ```

Going back changes the code, not the database. If a new version changed the database in a
way the old one cannot read, bring back the backup that was made before the update, see
[Restore](DOCKER.md#restore).

Files on the server must not be changed by hand, except `.env`. The update refuses to
start otherwise. After a change in `.env` run `docker compose up -d`, or with `--build` if
it was `SITE_URL`.

## 8. A copy of the backups

The backups are on the same disk as the database. Take a copy home at least once a week.
On the server:

```bash
sudo tar -czf ~/backups.tgz -C ~/reservia backups && sudo chown $USER ~/backups.tgz
```

On your own PC:

```bash
scp user@server:backups.tgz .
```

The file holds personal data. Keep it safe and delete it from the server afterwards.

## What was tried

On 2026-12-27 on a test machine with a certificate made by Caddy itself:

| What was done | Result |
| --- | --- |
| Pages, login and admin panel over `https://` | Work, the cookies are secure |
| `http://` and `www` | Lead to `https://` without `www` |
| Two visitors with different addresses | Counted apart, a made-up address is ignored |
| Update to a new version | New version runs |
| New version with a mistake in the build | Old version was not touched |
| API that does not start, broken nginx file | Went back by itself |
| Back to an older commit by hand | Works |
| Commit that is not in `main` | Refused |

On the real server the website opens at `https://reserviabd.com` with a certificate from
Let's Encrypt, and `www` leads there. The run from GitHub was not tried yet.
