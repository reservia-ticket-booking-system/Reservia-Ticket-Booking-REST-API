import {
  getBookings,
  makeCustomer,
  makeEvent,
  takeFreeTickets,
} from "./support/api";
import { endHoldsOf } from "./support/database";
import {
  fillLogin,
  fillPayment,
  newTransactionId,
  payFor,
  pickSeats,
  seat,
} from "./support/pages";
import { expect, test } from "./support/test";
import { admin, organizer } from "./setup/settings.mjs";

test("from the seat to the gate", async ({ openAs, customer }) => {
  const event = await makeEvent();
  const page = await openAs(customer, `/events/${event.id}/seats`);
  const transactionId = await payFor(page, "A3", "A4");

  const desk = await openAs(admin, `/admin/payments?search=${transactionId}`);
  await expect(desk.getByText(/৳\s1,000/)).toBeVisible();
  await desk.getByRole("button", { name: "Confirm" }).click();
  await desk.getByRole("button", { name: "Yes, confirm" }).click();
  await expect(desk.getByRole("button", { name: "Confirm" })).toBeHidden();

  await page.reload();
  await expect(page.getByRole("heading", { name: "You are in!" })).toBeVisible();
  await page.getByRole("link", { name: "Show ticket" }).click();
  await expect(page.getByRole("img", { name: "Code of your ticket" })).toBeVisible();
  const number = new URL(page.url()).pathname.split("/").pop()!;

  const gates = await Promise.all(
    [1, 2].map(() => openAs(organizer, `/organizer/scan?event=${event.id}`)),
  );
  for (const gate of gates) {
    await gate.getByRole("textbox", { name: "Ticket number" }).fill(number);
    await gate.getByRole("button", { name: "Find ticket" }).click();
    await expect(gate.getByRole("button", { name: "Let in" })).toBeVisible();
  }
  await gates[0].getByRole("button", { name: "Let in" }).click();
  await expect(gates[0].getByRole("dialog", { name: "Welcome" })).toContainText(customer.name);
  await gates[1].getByRole("button", { name: "Let in" }).click();
  await expect(gates[1].getByRole("dialog", { name: "Already used" })).toBeVisible();

  await page.reload();
  await expect(page.getByText("This ticket is used")).toBeVisible();
  await expect(page.getByRole("img", { name: "Code of your ticket" })).toBeHidden();
});

test("the code on the ticket changes by itself", async ({ openAs, customer }) => {
  const event = await makeEvent();
  const page = await openAs(customer, `/events/${event.id}/seats`);
  const transactionId = await payFor(page, "B1");
  const desk = await openAs(admin, `/admin/payments?search=${transactionId}`);
  await desk.getByRole("button", { name: "Confirm" }).click();
  await desk.getByRole("button", { name: "Yes, confirm" }).click();
  await expect(desk.getByRole("button", { name: "Confirm" })).toBeHidden();

  await page.clock.install();
  await page.reload();
  await page.getByRole("link", { name: "Show ticket" }).click();
  const drawing = page
    .getByRole("img", { name: "Code of your ticket" })
    .locator("path");
  const first = await drawing.getAttribute("d");
  await page.clock.runFor(31_000);
  await expect(drawing).not.toHaveAttribute("d", first!);
});

test("a seat that somebody else holds cannot be picked", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const path = `/events/${event.id}/seats`;
  const page = await openAs(customer, path);
  const other = await openAs(await makeCustomer(), path);
  await expect(other.getByText("Live", { exact: true })).toBeVisible();

  await pickSeats(page, "A5");
  await expect(seat(other, "A5")).toHaveAccessibleName(/Unavailable/);
  await seat(other, "A5").click({ force: true });
  await expect(seat(other, "A5")).toHaveAccessibleName(/Unavailable/);

  await page.getByRole("button", { name: "Give seat A5 back" }).click();
  await expect(seat(other, "A5")).toHaveAccessibleName(/Available/);
  await pickSeats(other, "A5");
});

test("an own seat stays held when live news comes with the answer", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const page = await openAs(customer);
  await page.addInitScript(() => {
    const drawLate = (draw: () => void) => setTimeout(draw, 100);
    Object.assign(window, { setImmediate: drawLate });
    window.EventSource = class extends EventSource {
      constructor(url: string | URL) {
        super(url);
        Object.assign(window, { liveSeats: this });
      }
    };
  });
  await page.goto(`/events/${event.id}/seats`);
  await expect(page.getByText("Live", { exact: true })).toBeVisible();

  await seat(page, "A5").evaluate(async (button: HTMLElement) => {
    const { liveSeats } = window as unknown as { liveSeats: EventSource };
    const id = Number(button.dataset.seat);
    const data = JSON.stringify({ seats: [{ id, availability: "Unavailable" }] });
    const { port1, port2 } = new MessageChannel();
    let wasBusy = false;

    button.click();
    await new Promise<void>((done) => {
      port1.onmessage = () => {
        const isBusy = button.ariaBusy === "true";
        if (wasBusy && !isBusy) return done();
        wasBusy ||= isBusy;
        liveSeats.dispatchEvent(new MessageEvent("changed", { data }));
        port2.postMessage(null);
      };
      port2.postMessage(null);
    });
  });
  await expect(seat(page, "A5")).toHaveAccessibleName(/Held by you/);
  await expect(page.getByRole("button", { name: "Give seat A5 back" })).toBeVisible();
});

test("a visitor sees the live map and comes back to it after the login", async ({
  page,
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const path = `/events/${event.id}/seats`;
  await page.goto(`/events/${event.id}`);
  await page.getByRole("link", { name: "Book seats" }).click();
  await expect(page).toHaveURL(path);
  await expect(page.getByText("Live", { exact: true })).toBeVisible();

  const other = await openAs(await makeCustomer(), path);
  await pickSeats(other, "A5");
  await expect(seat(page, "A5")).toHaveAccessibleName(/Unavailable/);

  await seat(page, "A6").click();
  const dialog = page.getByRole("dialog", { name: "Seat A6 is free" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(seat(page, "A6")).toBeFocused();
  await expect(seat(page, "A6")).toHaveAccessibleName(/Available/);

  await seat(page, "A6").click();
  await dialog.getByRole("link", { name: "Log in" }).click();
  await fillLogin(page, customer);
  await expect(page).toHaveURL(path);
  await expect(dialog).toBeHidden();
  await pickSeats(page, "A6");
  await expect(page.getByRole("button", { name: "Continue" })).toBeEnabled();
});

test("a seat that is given back is not shown as lost", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const path = `/events/${event.id}/seats`;
  const page = await openAs(customer, path);
  await pickSeats(page, "A5");
  await page.route(`**${path}`, async (route) => {
    const answer = await route.fetch();
    await new Promise((done) => setTimeout(done, 1500));
    await route.fulfill({ response: answer });
  });

  await page.getByRole("button", { name: "Give seat A5 back" }).click();
  await expect(seat(page, "A5")).toHaveAccessibleName(/Available/);
  await expect(page.getByText("The time for a seat is over")).toBeHidden();
});

test("seats can be picked with the keyboard, four at most", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const page = await openAs(customer, `/events/${event.id}/seats`);
  await expect(page.getByText("Live", { exact: true })).toBeVisible();

  await seat(page, "A1").focus();
  for (const name of ["A2", "A3", "A4", "A5"]) {
    await page.keyboard.press("ArrowRight");
    await expect(seat(page, name)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(seat(page, name)).toHaveAccessibleName(/Held by you/);
  }
  await page.keyboard.press("ArrowDown");
  await expect(seat(page, "B5")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("You have the most seats you can take")).toBeVisible();
  await expect(seat(page, "B5")).toHaveAccessibleName(/Available/);
});

test("a payment is never sent twice", async ({ openAs, customer }) => {
  const event = await makeEvent();
  const page = await openAs(customer, `/events/${event.id}/seats`);
  await pickSeats(page, "A6");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL("**/pay");
  const payPage = page.url();

  await fillPayment(page, newTransactionId());
  await page.getByRole("button", { name: "I have paid" }).dblclick();
  await expect(page.getByRole("heading", { name: "We are checking" })).toBeVisible();

  await page.goto(payPage);
  await expect(page).toHaveURL(/\/result$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: "We are checking" })).toBeVisible();

  const [booking, ...others] = await getBookings(customer);
  expect(others).toHaveLength(0);
  expect(booking.status).toBe("review");

  const desk = await openAs(admin, "/admin/payments?status=pending");
  await expect(
    desk.getByRole("list", { name: "Payments" }).getByRole("listitem").filter({
      hasText: `Booking ${booking.id} `,
    }),
  ).toHaveCount(1);
});

test("a lost connection keeps what was typed for the payment", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const page = await openAs(customer, `/events/${event.id}/seats`);
  await pickSeats(page, "A5");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL("**/pay");
  const transactionId = newTransactionId();
  await fillPayment(page, transactionId);

  await page.context().setOffline(true);
  await page.getByRole("button", { name: "I have paid" }).click();
  await expect(page.getByText("We cannot reach the server")).toBeVisible();
  const field = page.getByRole("textbox", { name: "Transaction ID" });
  await expect(field).toHaveValue(transactionId);

  await page.context().setOffline(false);
  await page.getByRole("button", { name: "I have paid" }).click();
  await expect(
    page.getByRole("heading", { name: "We are checking" }),
  ).toBeVisible();
});

test("seats show their numbers and a bus has an aisle", async ({ page }) => {
  const [bus, hall] = await Promise.all([
    makeEvent({ type: "bus", capacity: 8, seatsPerRow: 4 }),
    makeEvent({ capacity: 20, seatsPerRow: 10 }),
  ]);
  await page.goto(`/events/${bus.id}/seats`);
  await expect(seat(page, "A3")).toHaveText("A3");
  const left = async (name: string) =>
    (await seat(page, name).boundingBox())?.x ?? 0;
  const step = (await left("A2")) - (await left("A1"));
  expect((await left("A3")) - (await left("A2"))).toBeGreaterThan(step * 1.5);

  await page.goto(`/events/${hall.id}/seats`);
  await expect(seat(page, "B7")).toHaveText("7");
});

test("a used transaction ID is refused", async ({ openAs, customer }) => {
  const event = await makeEvent();
  const path = `/events/${event.id}/seats`;
  const transactionId = await payFor(await openAs(customer, path), "A7");

  const page = await openAs(await makeCustomer(), path);
  await pickSeats(page, "A8");
  await page.getByRole("button", { name: "Continue" }).click();
  await fillPayment(page, transactionId);
  await page.getByRole("button", { name: "I have paid" }).click();
  await expect(page.getByText("This transaction ID is already used.")).toBeVisible();
});

test("a payment for seats that are gone says so", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const page = await openAs(customer, `/events/${event.id}/seats`);
  await pickSeats(page, "A5");
  await page.getByRole("button", { name: "Continue" }).click();
  await fillPayment(page, newTransactionId());
  await endHoldsOf(event.id);
  const other = await openAs(await makeCustomer(), `/events/${event.id}/seats`);
  await pickSeats(other, "A5");
  await page.getByRole("button", { name: "I have paid" }).click();
  await expect(
    page.getByRole("heading", { name: "We could not keep your seats" }),
  ).toBeVisible();
  await expect(page.getByText(/sends the money back/)).toBeVisible();
});

test("a rejected payment shows the reason and can be sent again", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const page = await openAs(customer, `/events/${event.id}/seats`);
  const transactionId = await payFor(page, "B2");

  const desk = await openAs(admin, `/admin/payments?search=${transactionId}`);
  await desk.getByRole("button", { name: "Reject" }).click();
  const dialog = desk.getByRole("dialog", { name: "Reject this payment?" });
  await dialog
    .getByRole("textbox", { name: "Reason, the customer reads this" })
    .fill("The number has one digit too many.");
  await dialog.getByRole("button", { name: "Reject payment" }).click();
  await expect(dialog).toBeHidden();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Payment not found" })).toBeVisible();
  await expect(page.getByText("The number has one digit too many.")).toBeVisible();
  await page.getByRole("link", { name: "Send again" }).click();
  await fillPayment(page, newTransactionId());
  await page.getByRole("button", { name: "I have paid" }).click();
  await expect(page.getByRole("heading", { name: "We are checking" })).toBeVisible();
});

test("a cancelled booking gives the seats back", async ({ openAs, customer }) => {
  const event = await makeEvent();
  const page = await openAs(customer, `/events/${event.id}/seats`);
  await pickSeats(page, "B3", "B4");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL("**/pay");

  await page.goto(new URL(page.url()).pathname.replace("/pay", ""));
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(page.getByRole("button", { name: "Cancel booking" })).toBeHidden();
  await expect(page.getByText("Cancelled", { exact: true }).first()).toBeVisible();

  const other = await openAs(await makeCustomer(), `/events/${event.id}/seats`);
  await pickSeats(other, "B3", "B4");
});

test("free seats need no payment", async ({ openAs, customer }) => {
  const event = await makeEvent({ pricePerTicket: 0 });
  const page = await openAs(customer, `/events/${event.id}/seats`);
  await pickSeats(page, "A1");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Take your seats" })).toBeVisible();
  await page.getByRole("button", { name: "Get the tickets" }).click();
  await expect(page.getByRole("heading", { name: "You are in!" })).toBeVisible();
});

test("a customer with many tickets finds every one", async ({
  openAs,
  customer,
}) => {
  for (let events = 0; events < 6; events++) {
    const { id } = await makeEvent({ pricePerTicket: 0 });
    await takeFreeTickets(customer, id, 4);
  }

  const page = await openAs(customer, "/tickets");
  const tickets = page.getByRole("main").getByRole("listitem");
  await expect(page.getByText("1 to 20 of 24")).toBeVisible();
  await expect(tickets).toHaveCount(20);
  await page.getByRole("link", { name: "Page 2" }).click();
  await expect(page.getByText("21 to 24 of 24")).toBeVisible();
  await expect(tickets).toHaveCount(4);

  await page.goto("/tickets?page=9");
  await expect(page).toHaveURL("/tickets?page=2");
  await page.getByRole("link", { name: "Past" }).click();
  await expect(page.getByRole("heading", { name: "No past tickets" })).toBeVisible();
});
