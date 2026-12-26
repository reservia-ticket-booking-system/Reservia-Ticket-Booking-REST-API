# Tests of the website

The tests open the real website in a browser and use it like a person would:
register, pick seats, pay, confirm, scan. They run against the real backend with
its own empty database, so your own data is never touched and no mail leaves the PC.

## Before the first run

1. PostgreSQL and Redis are running, and the backend works on this PC
   (`reservia/.env` is filled in).
2. Build the backend once, and again after every pull that changes it:

   ```
   cd reservia
   npm install
   npm run build
   ```

3. Install the website:

   ```
   cd reservia-frontend
   pnpm install
   ```

The tests use Microsoft Edge, which is part of Windows. On another system run
`pnpm exec playwright install msedge` once.

## Run

| What | Command |
| --- | --- |
| Everything, with a fresh build | `pnpm test` |
| One file, without a new build | `pnpm exec playwright test booking` |
| Watch it step by step | `pnpm exec playwright test booking --ui` |
| Look at the last report | `pnpm exec playwright show-report` |

`pnpm test` takes about two minutes. After a change in `src/`, build again
before you run a single file, because the tests open the built website.

## What starts by itself

| Address | What |
| --- | --- |
| `localhost:3101` | The website |
| `localhost:3102` | The backend with the database `reservia_website_test` |
| `localhost:3103` and `3104` | A mailbox that catches every mail, so a test can read the code |
| `localhost:3105` | A stand-in for Google that signs logins for the tests |
| `localhost:3106` | The website again, with Google login switched on |
| `localhost:3107` | A stand-in for the assistant, so no test uses up a real question |
| `127.0.0.1:3108` | A stand-in for SSLCommerz with buttons to pay, fail and cancel |

The database `reservia_website_test` is deleted and made again at every start. Keep
nothing in it.

## What is tested

| File | What |
| --- | --- |
| `account.spec.ts` | Register, code, login, very fast login, wrong passwords, new password, a typed password that must go, log out |
| `google.spec.ts` | New customer with Google, same account later, refused logins, Google not reachable or not set up |
| `explore.spec.ts` | Filters in the link, event page, 404, light and dark |
| `landing.spec.ts` | The walk through the 3D hall, coming back to it, a late arrival, the seats at the end, and what shows without 3D or with less motion |
| `home.spec.ts` | The slideshow: arrows, pause, dragging, opening an event, less motion |
| `pictures.spec.ts` | The 3D pictures of the public pages, only the front event moves, the pages without 3D, and icons without a graphics card |
| `profile.spec.ts` | The 3D pass of every role, a new name on it, the lock that opens, and the page with less motion and without 3D |
| `booking.spec.ts` | From the seat to the gate, held seats, giving a seat back, payment twice, no connection while paying, rejected, cancelled, many tickets |
| `pay-online.spec.ts` | Tickets right after an online payment, failed, stopped, a slow bank, a made-up address |
| `gate.spec.ts` | Reading a ticket with the camera, no camera, no `https`, no cancelled events |
| `chat.spec.ts` | Asking as a visitor and as a customer, links in an answer, busy, the daily limit |
| `organizer.spec.ts` | New event, another place, blocked seats, a whole hall at once, deleting a seat, sale on and off, locations |
| `event-status.spec.ts` | Moving an event, cancelling it, asking an admin, refunds, tickets |
| `admin.spec.ts` | Accounts, IP blocks, editing an event, locations, blocking a row, audit log, charts |
| `safety.spec.ts` | Closed pages, made-up login, hidden tokens, foreign forms, headers |
| `phone.spec.ts` | Menu, picking with a finger, no sideways scrolling, dialogs and the assistant fit |

A server without a graphics card draws the 3D scenes and pictures
slowly in software. A visitor with such a device sees a picture or an icon. Only the
tests that call `allowSoftware3d` draw in 3D, that keeps the other tests fast. Their
files are in the project `3d` of `playwright.config.ts`, which runs one test at a time. How
smooth the 3D is has to be tried by hand, on a phone too.

The camera in `gate.spec.ts` is a drawn picture of a real ticket. How well a phone
reads a code in poor light or from a scratched screen has to be tried by hand. Phones
open the camera only on `localhost` or on an `https` address.

The window where a person picks a Google account belongs to Google and is not tested
here either. The backend checks the logins as always, only the key comes from the
stand-in. Try the real window by hand, see [google-login.md](google-login.md).

The stand-in assistant repeats the question. It shows that the window works, not that
the real answers are good. Ask the real one by hand after a change in its rules.

## Write a new one

- `customer` gives a new customer, `makeEvent()` a new event. Use them instead of the
  demo data, then tests can run at the same time.
- `openAs(person, path)` opens a browser of its own and logs in.
- Find things by the words people see: `getByRole("button", { name: "Continue" })`.
