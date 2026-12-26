# 0014: Cancelling and postponing an event

Date: 2026-12-26 · Status: proposed, accepted when Walid merges it

## Context

An event with bookings could not be deleted, and its date could not change. When a
singer was ill, nobody could tell the customers or give the money back in one step.
Walid's wish: customers may not cancel an event, the admin may, and an organizer
asks the admin as soon as people have booked.

Eventbrite lets nobody delete an event before the paid orders are refunded.
Ticketmaster pays back a cancelled event without a request, and tickets of a
postponed event stay valid for the new date.

## Decision

- **The admin cancels any event**, until its end. An event can also fail after the
  doors are open.
- **The organizer cancels the own event only while nobody loses anything**: no live
  booking, no payment to check and no refund to send, and only until the start.
- **Otherwise the organizer postpones it or sends a cancel request.** The request
  stops the ticket sales at once, so the number of refunds does not grow while the
  admin decides.
- **Cancelling is one step and final.** Bookings, tickets and holds are cancelled and
  the payments are set to refund together, or nothing happens. The 24-hour rule for
  customers does not count here.
- **bKash money is sent back by hand**, as before (ADR 0005). The payments show up as
  `refund_due`. A payment that is still being checked stays with the admin, because
  only the bKash account shows if the money came.
- **A new date must be later than the old one.** An earlier date would be over for
  people before they read the mail. Tickets stay valid, and whoever booked before the
  change may cancel until the new start with a full refund.
- **A cancelled event is not deleted.** Customers must still see what happened and
  where their money is. An event without any booking can still be deleted.

## Consequences

- A booking now waits for a moment while its event is being changed, and the other
  way round. Without this a customer could book in the same moment as the cancel and
  keep a valid ticket.
- Everybody gets a mail at once. A free Gmail account sends about 500 a day, so an
  event with more bookings needs a mail service. Mails that fail are tried
  again since ADR 0016.
- Nobody can undo a cancel, not even the admin. The organizer makes a new event.
