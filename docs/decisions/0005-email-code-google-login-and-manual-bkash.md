# 0005: Email code, Google login and manual bKash payment

Date: 2026-12-24 · Status: accepted

## Context

Reservia should be usable by real customers. There is no merchant account yet,
so no payment gateway can confirm a payment for us. Anybody could also register
with an email address that belongs to somebody else.

## Decision

- A new account opens after a 6-digit code from the mail. Any email provider
  works.
- Customers can use Google login instead. The backend checks the Google token
  itself. An existing account is linked only when Google runs that mailbox
  (Gmail or Google Workspace).
- Customers send the money to the bKash number in `.env` and enter the
  transaction ID. An admin compares it with the bKash account and confirms or
  rejects it. Seats are kept for `PAYMENT_REVIEW_HOURS`, 12 by default.
- The mock payment stays for development and is off in production.

## Consequences

- Tickets come after the admin confirms, not right away.
- Refunds are sent by hand, then marked as done.
- A made-up transaction ID can keep seats busy until somebody checks it. One
  customer can have at most 3 unchecked payments.
- With a merchant account later, only the number and `BKASH_ACCOUNT_TYPE`
  change. Automatic confirmation needs the bKash API and new code.
