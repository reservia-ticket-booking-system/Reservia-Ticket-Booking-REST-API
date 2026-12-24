# 0007: Live seat counts and a one-minute cache for the charts

Date: 2026-12-25 · Status: accepted by Walid

## Context

The event list needs the number of free seats and a "most popular" order. The
dashboards count the same sales again for every person who opens them.

## Decision

- **Free seats and popularity are counted when the list is opened.** A counter
  column in `resources` would be faster with a huge number of events, but every
  booking, cancel, refund and expired hold would have to change it, and one
  forgotten place makes it wrong.
- **Admin and organizer charts are kept in Redis for 60 seconds**
  (`STATS_CACHE_SECONDS`, `0` switches it off). A nightly table would be too much
  for the size of this project.

## Consequences

- With 3,000 events and 300,000 seats the list takes about 0.02 seconds and the
  popular order about 0.05 (measured on the development machine).
- A new sale can take up to a minute to show in a chart. The numbers of a
  customer (`/stats/me`) are never kept.
- When Redis is down the charts are counted every time.
