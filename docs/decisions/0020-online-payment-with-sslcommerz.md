# 0020: Online payment with SSLCommerz

Date: 2026-12-26 · Status: proposed, accepted when it is merged into `dev`

## Context

With bKash by transaction ID (ADR 0005) every ticket waits until an admin has looked at
the payment. Walid wants tickets that do not wait for an admin.

| Choice | Test account | Needs for real money | Problem |
| --- | --- | --- | --- |
| SSLCommerz | Free after registering, as far as we know | A merchant account with papers | Takes a fee per payment |
| bKash merchant API | Only after a request | A bKash merchant account | Only bKash |
| Reading the SMS of a phone | None | A phone that is always on | Not official, breaks easily |

## Decision

- **SSLCommerz, in the sandbox first.** One page has cards, bKash, Nagad and banks. The
  address, the store ID and the password are settings, so going live needs no new code.
- **bKash by hand stays** as the second way, and as the only one while the store ID is empty.
- **We never believe the browser.** The page the customer comes back to can be made up.
  The backend asks SSLCommerz itself and compares the transaction ID, the amount and the
  currency.
- **A started payment is only a row in `online_payments`.** A row in `payments` appears when
  the money has come, so the list of the admin has no payments that nobody made.
- **Nobody has to come back.** The backend asks again by itself: every minute for half an
  hour, every 10 minutes for 2 hours, then every hour for a day.
- **The admin is asked only in doubt:** SSLCommerz calls the payment risky, or the amount is
  different. Money that came too late or twice waits under "Refund due".
- **No package.** The two calls we need are plain web requests.

## Consequences

- Money is sent back by hand in the SSLCommerz panel, then marked in the admin panel.
- In the sandbox everybody gets real tickets for test money. The pay page says "Test mode"
  and the backend writes a warning when it runs in production.
- Name, email and phone number of the customer go to SSLCommerz. The privacy page says so.
- SSLCommerz can send its own message (IPN) only to a public address. On a laptop the
  return of the customer and the repeated question do the same work.
- The automatic tests use a stand-in. The real sandbox was tried by hand, that needs a
  store ID.
