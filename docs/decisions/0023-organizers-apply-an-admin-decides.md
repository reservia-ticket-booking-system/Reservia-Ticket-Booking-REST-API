# 0023: Organizers apply, an admin decides

Date: 2026-12-27 · Status: proposed, accepted when it is merged into `dev`

## Context

Until now only an admin could make an organizer, by hand in the user list. Somebody who
wants to sell tickets had to find and call an admin first. That does not work for a public
website. Letting everybody sell at once does not work either: customers send real money
for these events.

## Decision

- **A normal account first, then a short form.** The account has a checked email address,
  so the answer reaches the right person.
- **Every active admin gets a mail.** There is no separate address to set up, and a request
  does not wait for one person.
- **An admin says yes or no in the admin panel.** A no needs a reason. The customer gets
  it by mail and can apply again.
- **One open request per person.** The database makes sure of it.
- **A yes changes the same account.** There is no second login.
- **A yes ends all sessions of the person.** The website reads the role from the login, so
  an old login would still show the customer pages. After the next login the organizer
  pages open.
- **No change while a coming event is booked.** Tickets, QR codes and held seats belong to
  customer accounts. A new organizer could not open the own ticket any more. Past bookings
  do not matter.

## Consequences

- A person with a ticket for next month has to wait or use another account.
- An organizer cannot book with the same account. That was so before.
- Admins get one mail per request. The limit of the mail provider counts these too.
- The admin decides from what the person writes. Papers are not checked by the website.
