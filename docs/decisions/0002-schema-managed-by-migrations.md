# 0002. Manage the database schema with migrations only

- **Status:** Accepted
- **Date:** 2026-12-17
- **Deciders:** M. Jahan Walid (Product Owner), Claude (tech lead)

## Context

The backend used TypeORM `synchronize: true`, which changes the live schema
to match the entities every time the app starts. That is unsafe for a real
deployment: a renamed column is dropped and recreated (data lost), there is no
history, no review and no way to roll back. The faculty also asks for
migrations and database indexing. The repo had a `data-source.ts` and
`migration:*` scripts, but no migrations, and the data source only listed
three of the nine entities.

Most list and lookup queries filter on foreign keys (`user_id`,
`resource_id`, `booking_id`, ...), on `status` and on dates. PostgreSQL does
not index foreign key columns by itself, so those queries scan whole tables as
data grows.

## Decision

1. `synchronize` is **off**. The schema changes only through TypeORM
   migrations in `reservia/src/database/migrations/`.
2. One shared path helper (`src/database/typeorm.paths.ts`) gives the entity
   and migration globs to both the app and the CLI data source, so they can
   never disagree. It works from `src/` (ts-node) and `dist/` (Docker).
3. Two starting migrations:
   - `InitialSchema` – generated from the entities as they were, so it
     equals what `synchronize` created.
   - `AddQueryIndexes` – 17 B-tree indexes for foreign keys and common
     filters (bookings by user/resource/status, payments by booking+status,
     holds by status+expiry, audit logs by entity/user/date, resources by
     organizer/location/start date/type, seats by resource+status, ...).
     Indexes are declared with `@Index` on the entities so future
     `migration:generate` runs stay in step.
4. Migrations run either by hand (`npm run migration:run`, or
   `migration:run:prod` from `dist/`) or on start-up with the new env variable
   `DATABASE_MIGRATIONS_RUN=true` (default `false`). Containers and Kubernetes
   will use a separate migration step.
5. `npm run migration:check` fails when entities and migrations disagree; CI
   will run it.

## Consequences

- Every schema change needs a reviewed migration file in the same PR.
- Local databases created by `synchronize` must be dropped and recreated once
  (no production data exists yet).
- Rollback is possible with `migration:revert`.
- Each index costs a little on writes; the tables are read far more than
  written, so that is acceptable. Search with `ILIKE '%text%'` is not helped
  by these indexes; trigram indexes can be added later if needed.
