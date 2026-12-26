# 0023: Organizers apply without a login, an admin decides

Date: 2026-12-27 · Status: proposed, accepted when it is merged into `dev`

## Context

Until now only an admin could make an organizer, by hand in the user list. Somebody who
wants to sell tickets had to find and call an admin first. That does not work for a public
website. Letting everybody sell at once does not work either: customers send real money
for these events.

A first version let a customer apply and changed the customer account into an organizer.
That mixed two different things: tickets belong to a person, events belong to an
organization. A customer with a ticket could not become an organizer without losing the
way to the ticket.

## Decision

- **An organizer account is separate.** It has the email and the name of the organization.
  A customer account never becomes an organizer by a request.
- **The form needs no login and no password.** It has four fields: organization, email,
  phone and what they organize. A short form is easier to finish.
- **A code confirms the email first.** Only then the request exists for the admins. So
  nobody can fill the list with addresses of other people.
- **Every active admin gets a mail.** There is no separate address to set up, and a request
  does not wait for one person.
- **A yes makes the account.** The mail has a link to choose a password. It works once, for
  seven days. After that "Forgot password?" does the same.
- **A no needs a reason.** It comes by mail, and they can apply again.
- **One open request per email.** The database makes sure of it.
- **Only visitors see the way to apply:** in the menu, in one band on the landing page and
  under the register form. Customers do not need it.

## Consequences

- Somebody who buys and sells needs two accounts with two emails.
- An organizer cannot book with the organizer account. That was so before.
- Requests that nobody confirms are deleted after a day, when the next request comes.
- Admins get one mail per request. The limit of the mail provider counts these too.
- The admin decides from what the organization writes. Papers are not checked by the
  website.
- The mail with the password link waits in `queued_mails` until it is sent, then the row is
  deleted. Other password links are never stored. Here a lost mail would be worse, because
  nobody else tells the organizer about the yes.
- How an organizer gets the money for sold tickets is not part of this. It needs its own
  decision before real sales.
