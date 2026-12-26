# 0010: Events with up to 5000 seats

Date: 2026-12-25 · Status: accepted by Walid

## Context

An event could have at most 260 seats. That number came from the first version:
26 rows with one letter, 10 seats each. It is too small for a concert.

## Decision

- **An event can have up to 5000 seats**, at most 50 in a row and 702 rows. After
  row `Z` come `AA`, `AB` and so on to `ZZ`. Every ticket still has its own seat.
- 1300 seats would have needed no new row names, but no big hall fits in it.
  Standing tickets without a seat would change holds, bookings, payments and
  tickets, so they wait until somebody needs them.
- **Free seats are counted from the other side**: capacity minus the seats that are
  sold, held or blocked. Before, every seat of every event in the list was read.

## Consequences

- No migration, the columns were wide enough.
- Row names must be sorted by length first, otherwise `AA` comes before `B`. Use
  `inSeatOrder` from `src/seats/seat-rows.ts` in every query.
- The seat map of 5000 seats is 557 KB, or 31 KB with gzip while the hall is empty.
  Switch gzip on in nginx. The website should draw such a map in parts.
- One API process builds about 90 of these maps a second. When 500 people open the
  map in the same moment, half have it after 3 seconds and all after 6. Keeping one
  copy for a second would help, but then a map can be a second old.
