# 0012: Kubernetes with plain files on a local cluster

Date: 2026-12-26 · Status: proposed, accepted when Walid merges it

## Context

The faculty asks for Kubernetes. A cluster that is always online costs more than the
one small server that Reservia needs, and Walid decided against a paid cluster. So
Kubernetes must run on a PC and still show the real thing.

## Decision

- **kind** makes the cluster, because it runs in the Docker we already have and is
  the same on every PC.
- **Plain YAML with Kustomize**, which is part of `kubectl`. Helm would be one more
  tool and helps only when many people install the same project in different ways.
- **Our own nginx stays the only way in**, with the same rules as in Compose
  (ADR 0011). An ingress controller would be a second nginx with other settings.
- **Migrations are a Job.** Every API waits until no migration is open, so new code
  never meets an old database.
- **Two copies of the API, one website.** Limits, login locks and blocks are in
  Redis, so copies of the API agree. The website keeps a cache in its own memory.
- **Everything is closed first.** Network rules open only the ways that are needed.
  The namespace has the strictest level of Kubernetes (`restricted`): no root, no
  extra rights. All file systems are read-only except the disks and `/tmp`.
- **The check for "alive" does not ask the database.** If it did, a short break of
  the database would restart every API. The check for "ready" does ask it.
- **`IP_ALLOWLIST` takes ranges** such as `10.244.0.0/16`. In a cluster the website
  gets a new address with every start, so a single address does not work.

## Consequences

- `k8s/nginx.conf` is nearly the same as `nginx/default.conf`. A change in one
  usually belongs in the other.
- `IP_ALLOWLIST` with a mistake stops the API at the start. Before, a mistake was
  silently ignored.
- PostgreSQL has one copy. A second one and automatic backups need more than this
  project has to show.
