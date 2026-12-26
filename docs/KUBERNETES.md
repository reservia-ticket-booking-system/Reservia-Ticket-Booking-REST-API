# Kubernetes

The same Reservia as in [DOCKER.md](DOCKER.md), on a small Kubernetes cluster that
runs inside Docker on your own PC. It costs nothing and nothing goes online. Why it
is built this way is in [ADR 0012](decisions/0012-kubernetes-with-plain-files.md).

The live site does not need this. One server with Docker Compose is enough for it.

## What runs

| Name | Kind | Copies | What it does |
| --- | --- | --- | --- |
| `nginx` | Deployment | 1 | The only one with a port outside, `30080` |
| `website` | Deployment | 1 | Next.js |
| `api` | Deployment | 2 | NestJS |
| `migrate` | Job | runs once | Brings the database up to date, the API waits for it |
| `postgres` | StatefulSet | 1 | Database, disk of 5 GB |
| `redis` | StatefulSet | 1 | Limits, blocked addresses, login locks, disk of 1 GB |

All files are in `k8s/`. `kustomization.yaml` lists them and holds the settings that
are not secret. Passwords come from `k8s/.env`.

## First start

You need Docker, `kubectl` (comes with Docker Desktop) and
[kind](https://kind.sigs.k8s.io/docs/user/quick-start/#installation). On Windows:

```bash
winget install Kubernetes.kind
```

Run every command from the root of the repository. If the Compose version is
running, stop it first with `docker compose down`, both use port 8080.

1. Copy `k8s/.env.example` to `k8s/.env` and fill it in as in
   [DOCKER.md](DOCKER.md#first-start). Do not put quotes around the values. This
   file never goes into Git.
2. Make the cluster:

   ```bash
   kind create cluster --config k8s/kind.yaml
   ```

3. Build the two images:

   ```bash
   docker build -t reservia-api reservia
   ```
   ```bash
   docker build -t reservia-website --build-arg API_URL=http://api:3000 --build-arg SITE_URL=http://localhost:8080 reservia-frontend
   ```

4. Give them to the cluster:

   ```bash
   kind load docker-image reservia-api reservia-website --name reservia
   ```

5. Start everything:

   ```bash
   kubectl apply -k k8s
   ```

6. Wait until it is ready:

   ```bash
   kubectl -n reservia rollout status deployment/website
   ```

7. Open <http://localhost:8080> and log in with `SEED_ADMIN_EMAIL`.

### Demo data

Only for trying things out, the passwords are public:

```bash
cat reservia/scripts/seed-demo.mjs | kubectl -n reservia exec -i deploy/api -c api -- env NODE_ENV=development node --input-type=module -
```

## Every day

| Task | Command |
| --- | --- |
| What is running | `kubectl -n reservia get pods` |
| Log of the API | `kubectl -n reservia logs -l app=api -c api -f` |
| Why something does not start | `kubectl -n reservia describe pod -l app=api` |
| Three copies of the API | `kubectl -n reservia scale deployment/api --replicas=3` |
| Back to the version before | `kubectl -n reservia rollout undo deployment/api` |
| Delete everything, data too | `kind delete cluster --name reservia` |

`rollout undo` goes back to the old settings. It goes back to old code only if the
new image had another name, for example `reservia-api:2`.

## Update

Build and load the images again (steps 3 and 4), then:

```bash
kubectl -n reservia delete job migrate --ignore-not-found
```
```bash
kubectl apply -k k8s
```
```bash
kubectl -n reservia rollout restart deployment/api deployment/website
```

A new copy must answer before an old one stops, so visitors do not notice. After a
change in `k8s/.env` only the first two commands are needed.
`DATABASE_USERNAME`, `DATABASE_PASSWORD` and `DATABASE_NAME` count only when the
database is made.

## Backup and restore

The backup holds personal data: keep it outside the repository.

```bash
kubectl -n reservia exec postgres-0 -- sh -c 'pg_dump -U $POSTGRES_USER -Fc $POSTGRES_DB -f /tmp/reservia.dump'
```
```bash
kubectl -n reservia cp postgres-0:/tmp/reservia.dump ../reservia.dump
```

The restore replaces what is in the database now:

```bash
kubectl -n reservia scale deployment/api --replicas=0
```
```bash
kubectl -n reservia cp ../reservia.dump postgres-0:/tmp/reservia.dump
```
```bash
kubectl -n reservia exec postgres-0 -- sh -c 'pg_restore -U $POSTGRES_USER -d $POSTGRES_DB --clean --if-exists --single-transaction /tmp/reservia.dump'
```
```bash
kubectl -n reservia scale deployment/api --replicas=2
```

The posters are on the disk `uploads` and are not part of this backup.

## Who may talk to whom

`network.yaml` closes everything and then opens only this:

| From | To |
| --- | --- |
| Outside | `nginx` |
| `nginx` | `website` |
| `website` | `api` |
| `api` | `postgres`, `redis`, the internet (mail, Google) |
| `migrate` | `postgres` |

## What was tried

On 2026-12-26, on a cluster with one machine:

- Register with a mail code, live seat map, booking, bKash payment, ticket and
  poster upload in the browser, with two copies of the API.
- 16 connections between the parts: the ones in the table above work, all others are
  closed. The sandbox could not run the network part of kind itself, so
  `kube-router` checked the rules there.
- All parts updated while three visitors kept opening pages: 599 pages, none failed.
- One API stopped: 256 pages, none failed. Kubernetes started it again.
- Database deleted and started again: 7 seconds, nothing lost.
- The whole machine restarted: the site was back after 58 seconds.
- Backup, empty database, restore: the same number of users, bookings, tickets and
  payments.

## Good to know

- **The website runs once.** It remembers the list of places by itself. A second
  copy would show a new place up to an hour later.
- **More than one machine** needs a disk for `uploads` that several machines can
  use. The disk of kind belongs to one machine.
- **`IP_ALLOWLIST` is the address range of the cluster** (`podSubnet` in
  `kind.yaml`). Another cluster has another range, change it in
  `kustomization.yaml`.
- **Keep `externalTrafficPolicy: Local`** in `nginx.yaml`. Without it the address of
  the visitor is lost and the limits do not work.
