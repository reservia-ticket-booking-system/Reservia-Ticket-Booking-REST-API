# 0022: Updates by GitHub, with a way back

Date: 2026-12-27 · Status: proposed, accepted when it is merged into `dev`

## Context

Updating the server by hand is slow and easy to get wrong. A bad version must not stay
online until somebody notices.

## Decision

- **GitHub only starts the update, the server does it.** `deploy/deploy.sh` is on the
  server and can be started by hand too, so we do not depend on GitHub.
- **Only `main`, and only after the checks passed.** The script also refuses a commit that
  is not in `main`.
- **The key of GitHub can do one thing.** The server ties it to the script. Whoever steals
  it can start an update of our own code and nothing else.
- **The images are built on the server.** A registry would need another account, and the
  address of the website is built into the image anyway.
- **It goes back by itself** when a service is not healthy or the website does not open. The
  images of the version before stay for that.
- **A backup comes before every update.**

## Consequences

- The website is offline for a short moment during the switch.
- Going back does not undo a migration. Migrations should only add things, so that the
  version before still works.
- Building needs memory, the server gets 2 GB of swap.
