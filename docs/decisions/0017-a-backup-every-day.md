# 0017: A backup every day

Date: 2026-12-26 · Status: proposed, accepted when Walid merges it

## Context

The backup was a list of commands that somebody had to type. If nobody thinks of it,
there is no backup, and then nobody knows who paid for which seat.

## Decision

- **A service `backup` in `docker-compose.yml`** makes one every day at 03:00. It uses
  the same image as the database, so `pg_dump` always has the right version and there is
  nothing new to install.
- **It looks whether a backup is missing** and does not only wait for the clock. If the
  machine was off at 03:00, the backup is made at the next start. If one fails, it tries
  again after 10 minutes.
- **A backup counts only when it is complete.** It is made in a hidden folder, read once
  as a check, and gets its name at the end.
- **The newest 7 always stay**, no matter how old they are. Older ones go only after a
  new one worked.
- **The restore is all or nothing**, and it saves the state of now first. A wrong
  choice can be undone.
- **The API must be stopped for a restore.** Otherwise a visitor could book in the middle
  of it. The script checks this.
- **The backups are in a normal folder** and not in a Docker volume.
  `docker compose down --volumes` deletes volumes, and a folder is easy to copy.

## Consequences

- Up to one day of bookings can be lost. Less than that needs a copy of every change of
  the database, which is too much for this project.
- The backups are on the same machine. If the disk breaks, they are gone too. A copy in
  another place comes with the server.
- The files are not encrypted. Only the administrator of the machine can read them.
- The Kubernetes version has no automatic backup.
