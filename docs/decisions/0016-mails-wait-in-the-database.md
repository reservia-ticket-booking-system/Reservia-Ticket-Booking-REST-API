# 0016: Mails wait in the database

Date: 2026-12-26 · Status: proposed, accepted when Walid merges it

## Context

A mail was sent once, right after the change. When that failed, it was only in the log.
Tried with a stand-in for the mail server:

| What happened | Before | Now |
| --- | --- | --- |
| The mail server is off for half a second | Code and ticket mail lost | Both arrive |
| "Try again later" for one address | Lost | Arrives with the next try |
| The API crashes after cancelling an event with 300 bookings | 0 of 300 arrive | 300 of 300 after the restart |
| The mail server takes only 20 a second, event with 300 bookings | 40 of 300 arrive | The rest waits and is sent later |

A lost code is a small problem, the person asks for a new one. A lost "event is
cancelled" is a big one: people travel to an event that does not happen.

## Decision

- **Mails are written into the table `queued_mails` in the same transaction as the
  change.** Either both are there or none.
- **The API sends them itself**, no extra program. Several copies of the API do not send
  the same mail, because each one reserves its mails in the table.
- **PostgreSQL and not Redis.** Redis is not part of the transaction, and its data can
  be lost.
- **Codes and reset links are not stored.** Whoever reads the table or a backup could
  log in with them. They are tried again for 45 seconds from memory. After a minute a
  new code can be asked for, so an old one never comes after a new one.
- **Sent mails are deleted**, because they hold names and addresses.
- **After 3 days we give up.** Older news helps nobody.

## Consequences

- A mail goes out up to 2 seconds later than before.
- A mail can come twice if the API crashes between sending and deleting it. Twice is
  better than never.
- "Sent" means that the mail provider took it. If it bounces later, we do not see that.
- Mails that wait longer than 3 days are lost, for example over the daily limit of a free
  plan. See [COST_ESTIMATE.md](../COST_ESTIMATE.md#mail).
