# 0008: Live seat map, bKash messages and a ticket code that changes

Date: 2026-12-25 · Status: the three main choices are from Walid, the details wait for his review

## Context

Customers see a seat as free until they reload the page. The admin compares every
bKash payment by hand. A ticket is only a number, so a friend can use a photo of
it.

## Decision

- **Live seat map with server-sent events.** WebSocket can talk both ways, but the
  page only has to listen and it needs another package. Asking every few seconds
  is simpler, but every visitor would cost requests all the time.
- **One look at the database per second for each event that is being watched**,
  shared by all its visitors. The other way is to send a message from every place
  that changes a seat. Holds also run out by themselves, without any code running,
  and a forgotten place would show a wrong seat.
- **The admin pastes the bKash messages.** An app that forwards the messages would
  need no work, but it reads all SMS of the phone. The bKash API needs a merchant
  account.
- **All three must match: transaction ID, amount and sender number.** Everything
  else stays for the admin.
- **The ticket code changes every 30 seconds and is made on the phone** from a key
  of that ticket. The code before and after the current one also works, because a
  scan takes a moment and clocks differ.
- **The key is calculated from `JWT_SECRET`**, so there is no new column and no
  secret in the database.

## Consequences

- Open streams are closed after 30 minutes and when the server stops. The browser
  connects again.
- With several servers each one asks the database for itself. That is fine for a
  few servers.
- A change in the text of the bKash message makes it `unreadable`. The admin can
  still confirm by hand.
- The message format was taken from public examples. It has to be tried once with
  real messages from Walid's phone.
- Two people with the same open ticket on two phones can both show a code, but only
  the first one gets in.
- Since 2026-12-28 tickets have their own `TICKET_CODE_SECRET`, so a new `JWT_SECRET`
  does not touch them. When it is empty, `JWT_SECRET` is used as before.
