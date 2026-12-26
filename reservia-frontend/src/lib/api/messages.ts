type Message = { title: string; text: string };

const messages: Record<string, Message> = {
  WRONG_LOGIN: {
    title: "Email or password is wrong",
    text: "Check both and try again.",
  },
  TOO_MANY_LOGIN_TRIES: {
    title: "Too many wrong passwords",
    text: "Login is closed for this account for a while.",
  },
  ACCOUNT_DISABLED: {
    title: "This account is switched off",
    text: "Write to us if you think this is a mistake.",
  },
  GOOGLE_LOGIN_FAILED: {
    title: "Google login did not work",
    text: "Try again, or use your email and password.",
  },
  GOOGLE_LOGIN_OFF: {
    title: "Google login is not ready",
    text: "Use your email and password for now.",
  },
  USE_PASSWORD_LOGIN: {
    title: "This email already has an account",
    text: "Log in with your email and password.",
  },
  TOO_MANY_REQUESTS: {
    title: "Too many tries",
    text: "Wait a moment, then try again.",
  },
  IP_BLOCKED: {
    title: "Too many tries",
    text: "Your network is blocked for a while.",
  },
  WRONG_EMAIL_CODE: {
    title: "The code is wrong or too old",
    text: "Check your mail or ask for a new code.",
  },
  RESET_LINK_INVALID: {
    title: "This link is too old",
    text: "Ask for a new one.",
  },
  NO_PASSWORD_SET: {
    title: "This account has no password yet",
    text: "Log out and use “Forgot password” to set one.",
  },
  SEAT_HELD: {
    title: "This seat is already held",
    text: "Somebody was faster. Pick another green seat.",
  },
  SEAT_SOLD: {
    title: "This seat is already sold",
    text: "Somebody was faster. Pick another green seat.",
  },
  SEAT_BLOCKED: {
    title: "This seat is not for sale",
    text: "Pick another green seat.",
  },
  SEAT_LIMIT: {
    title: "You have the most seats you can take",
    text: "Give one back to pick another. Seats you booked before count too.",
  },
  RESOURCE_NOT_OPEN: {
    title: "This event is not on sale",
    text: "The organizer closed the booking.",
  },
  RESOURCE_STARTED: {
    title: "This event has started",
    text: "Seats cannot be booked now.",
  },
  EVENT_OVER: {
    title: "This event is over",
    text: "It cannot be changed any more.",
  },
  RESOURCE_CANCELLED: {
    title: "This event is cancelled",
    text: "It cannot be changed or booked any more.",
  },
  CANCEL_NEEDS_ADMIN: {
    title: "An admin has to cancel this event",
    text: "Somebody booked it or still waits for money. Send your reason to the admin.",
  },
  CANCEL_REQUESTED: {
    title: "You asked to cancel this event",
    text: "The sale stays closed until an admin answers.",
  },
  NO_CANCEL_REQUEST: {
    title: "This is already answered",
    text: "Load the page again to see the event as it is now.",
  },
  HOLD_ENDED: {
    title: "The time for a seat is over",
    text: "Pick your seats again.",
  },
  HOLD_IN_BOOKING: {
    title: "This seat is already in a booking",
    text: "Open “My bookings” to pay for it or cancel it.",
  },
  BOOKING_IN_REVIEW: {
    title: "We are checking your payment",
    text: "You can cancel after the check.",
  },
  BOOKING_CANCELLED: {
    title: "This booking is already cancelled",
    text: "There is nothing left to do.",
  },
  BOOKING_EXPIRED: {
    title: "The time for this booking is over",
    text: "The seats are free for everybody again.",
  },
  TOO_LATE_TO_CANCEL: {
    title: "It is too late to cancel",
    text: "The event starts soon, so the booking stays.",
  },
  TICKET_USED: {
    title: "A ticket of this booking is already used",
    text: "The booking cannot be cancelled any more.",
  },
  CHECK_IN_NOT_OPEN: {
    title: "The gate is not open yet",
    text: "Tickets work from a few hours before the start. This one is still good.",
  },
  TOO_MANY_WAITING_PAYMENTS: {
    title: "You have too many payments waiting",
    text: "Wait until we have checked them, then send this one.",
  },
  BKASH_OFF: {
    title: "bKash payment is not ready",
    text: "Do not send money now. Try again later.",
  },
  ONLINE_PAYMENT_OFF: {
    title: "Online payment is not ready",
    text: "Pay with bKash or try again later.",
  },
  ONLINE_PAYMENT_NOT_STARTED: {
    title: "The payment page did not open",
    text: "Nothing was paid. Try again in a moment.",
  },
  SEATS_LOST: {
    title: "The seats are gone",
    text: "Reject it, switch on “The money did come” and send the money back.",
  },
  NO_SMS_FOUND: {
    title: "No bKash message found",
    text: "Copy the whole message, from “You have received” to the date.",
  },
  TOO_MANY_SMS: {
    title: "Too many messages",
    text: "Paste up to 50 at a time.",
  },
  NOT_YOURS: {
    title: "This belongs to another account",
    text: "Log in with the account that made it.",
  },
  NOT_FOUND: {
    title: "This does not exist any more",
    text: "Somebody deleted it. Load the page again.",
  },
  CHANGED_AT_SAME_MOMENT: {
    title: "Somebody changed this at the same moment",
    text: "Look at it again, then try once more.",
  },
  RESOURCE_HAS_BOOKINGS: {
    title: "People already booked this event",
    text: "It cannot be deleted. Open “Edit” to move or cancel it.",
  },
  RESOURCE_HAS_HOLDS: {
    title: "Somebody is picking seats right now",
    text: "Take it off sale, then try again in 15 minutes.",
  },
  ORGANIZER_REQUEST_OPEN: {
    title: "Your request is already with us",
    text: "We answer by mail.",
  },
  ORGANIZER_REQUEST_ANSWERED: {
    title: "This request is already answered",
    text: "Load the page again to see the answer.",
  },
  HAS_COMING_BOOKINGS: {
    title: "There is still a booking for a coming event",
    text: "Tickets stay in a customer account. It works after the event, or with another account.",
  },
  USER_IN_USE: {
    title: "This person has bookings or events",
    text: "The role has to stay. Switch the account off instead.",
  },
  OWN_ACCOUNT: {
    title: "This is your own account",
    text: "Another admin has to change this.",
  },
  LOCATION_EXISTS: {
    title: "This location is already there",
    text: "The same name and address exist.",
  },
  LOCATION_IN_USE: {
    title: "An event uses this location",
    text: "It cannot be deleted. Switch it off instead.",
  },
  LOCATION_NOT_ACTIVE: {
    title: "This location is switched off",
    text: "Pick another one or switch it on.",
  },
  SEAT_EXISTS: {
    title: "This seat is already there",
    text: "Pick another row or number.",
  },
  SEAT_IN_USE: {
    title: "Somebody picked this seat before",
    text: "It cannot be deleted. Block it instead.",
  },
  LAST_SEAT: {
    title: "This is the last seat",
    text: "An event needs at least one seat.",
  },
  RESOURCE_FULL: {
    title: "The hall is full",
    text: "An event can have 5000 seats.",
  },
  SESSION_ENDED: {
    title: "Your login ended",
    text: "Log in again to go on.",
  },
  UNAUTHORIZED: {
    title: "Your login ended",
    text: "Log in again to go on.",
  },
  CHAT_OFF: {
    title: "The assistant is switched off",
    text: "Read “Questions” or write to us.",
  },
  CHAT_BUSY: {
    title: "The assistant is busy",
    text: "Try again in a minute.",
  },
  CHAT_LIMIT: {
    title: "No questions left for today",
    text: "You can ask again after 6 AM.",
  },
  CHAT_USED_UP: {
    title: "The assistant has no answers left",
    text: "It starts again after 6 AM.",
  },
  SERVICE_UNAVAILABLE: {
    title: "We cannot reach the server",
    text: "Try again in a moment.",
  },
};

const unknown: Message = {
  title: "Something broke",
  text: "Try again in a moment.",
};

export function messageFor(code: string): Message {
  return messages[code] ?? unknown;
}
