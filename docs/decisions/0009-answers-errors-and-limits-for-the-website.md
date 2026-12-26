# 0009: Answers, errors and limits made for the website

Date: 2026-12-25 · Status: accepted by Walid · Changes points 3 and 4 of ADR 0004

## Context

Before starting the website, the backend was checked from its side. Visitors of
the website all come from one address, the website server, so one busy minute
could block everybody for 15 minutes. Errors had only a sentence. Swagger did not
say what most routes answer, and some answers showed more about a person than
needed.

## Decision

- **People who are logged in are counted by account**, 100 requests a minute for
  each route. Everybody else is counted by address with a higher limit, 300. Only
  the login and code routes can lead to an automatic block. Counting only by
  address would punish a campus with one address, and a much higher limit for all
  would protect nothing.
- **Every error has a `code`** that never changes, next to the sentence, and
  `fields` for the form.
- **Every route has an answer class** in `src/<module>/responses`. Only the fields
  listed there leave the API, and Swagger is made from the same classes. Hiding
  single fields of the entities would be less work, but a new column would then be
  public until somebody remembers to hide it.
- **Money is a number** in the answers (`800`, not `"800.00"`). PostgreSQL still
  calculates with exact decimals.
- **An organizer sees the name, email and phone of the customer.** The customer
  sees only the name of the organizer.

## Consequences

- The website must pass on the address of the visitor and the API must not be
  reachable from outside without it. See "Website in front of the API" in the
  backend README.
- A new column shows up in an answer only after it is added to the class.
- Copying the listed fields costs a little time. The seat map of 260 seats went
  from about 570 to 490 requests a second on the development machine.
- A large sum would lose cents only above 90,000,000,000,000 taka.
