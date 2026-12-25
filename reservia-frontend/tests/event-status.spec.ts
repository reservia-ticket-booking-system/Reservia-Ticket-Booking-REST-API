import type { Page } from "@playwright/test";
import { getBookings, makeEvent } from "./support/api";
import {
  fillPayment,
  newTransactionId,
  payFor,
  pickSeats,
} from "./support/pages";
import { expect, test } from "./support/test";
import { admin, organizer } from "./setup/settings.mjs";

async function confirmPayment(desk: Page, transactionId: string) {
  await desk.goto(`/admin/payments?search=${transactionId}`);
  await desk.getByRole("button", { name: "Confirm" }).click();
  await desk.getByRole("button", { name: "Yes, confirm" }).click();
  await expect(desk.getByRole("button", { name: "Confirm" })).toBeHidden();
}

test("an organizer cancels an event that nobody booked", async ({
  page,
  openAs,
}) => {
  const event = await makeEvent();
  const host = await openAs(organizer);
  await host.goto(`/organizer/events/${event.id}`);
  await host.getByRole("button", { name: "Cancel event" }).click();
  const dialog = host.getByRole("dialog");
  await dialog.getByRole("textbox", { name: /Reason/ }).fill("No");
  await dialog.getByRole("button", { name: "Cancel for good" }).click();
  await expect(
    dialog.getByText("Write a reason with 5 to 200 letters."),
  ).toBeVisible();

  await dialog
    .getByRole("textbox", { name: /Reason/ })
    .fill("The singer is ill.");
  await dialog.getByRole("button", { name: "Cancel for good" }).click();
  await expect(
    dialog.getByRole("heading", { name: "The event is cancelled" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(dialog).toBeHidden();
  await expect(
    host.getByRole("heading", { name: "This event is cancelled" }),
  ).toBeVisible();
  await expect(
    host.getByRole("button", { name: "Move the date" }),
  ).toBeHidden();
  await expect(host.getByRole("textbox", { name: "Event name" })).toBeHidden();

  await page.goto(`/events/${event.id}`);
  await expect(
    page.getByRole("heading", { name: "This event is cancelled" }),
  ).toBeVisible();
  await expect(page.getByText("The singer is ill.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Book seats" })).toBeHidden();
});

test("a moved event keeps its tickets and can be cancelled late", async ({
  openAs,
  customer,
}) => {
  const start = Date.now() + 5 * 3_600_000;
  const event = await makeEvent({
    startsAt: new Date(start).toISOString(),
    endsAt: new Date(start + 3_600_000).toISOString(),
  });
  const buyer = await openAs(customer);
  await buyer.goto(`/events/${event.id}/seats`);
  const transactionId = await payFor(buyer, "A1");
  const desk = await openAs(admin);
  await confirmPayment(desk, transactionId);
  const [booking] = await getBookings(customer);
  await buyer.goto(`/bookings/${booking.id}`);
  await expect(buyer.getByText("Too late to cancel")).toBeVisible();

  const host = await openAs(organizer);
  await host.goto(`/organizer/events/${event.id}`);
  await host.getByRole("button", { name: "Move the date" }).click();
  const dialog = host.getByRole("dialog");
  const day = await dialog.getByLabel("New start").inputValue();
  await dialog.getByLabel("New start").fill("2020-01-01T10:00");
  await dialog
    .getByRole("textbox", { name: /Reason/ })
    .fill("The hall is flooded.");
  await dialog.getByRole("button", { name: "Move the event" }).click();
  await expect(
    dialog.getByText("The new start must be later than the old one."),
  ).toBeVisible();

  await dialog.getByRole("button", { name: "1 day" }).click();
  await expect(dialog.getByLabel("New start")).not.toHaveValue(day);
  await dialog.getByRole("button", { name: "Move the event" }).click();
  await expect(dialog).toBeHidden();
  await expect(host.getByText("The new date is saved.")).toBeVisible();
  await expect(host.getByText("New date", { exact: true })).toBeVisible();

  await buyer.reload();
  await expect(
    buyer.getByRole("heading", { name: /^New date:/ }),
  ).toBeVisible();
  await buyer.getByRole("button", { name: "Cancel booking" }).click();
  await buyer.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(buyer.getByText("Refund on its way")).toBeVisible();
});

test("a booked event is cancelled by an admin after a request", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const buyer = await openAs(customer);
  await buyer.goto(`/events/${event.id}/seats`);
  const transactionId = await payFor(buyer, "B1", "B2");
  const desk = await openAs(admin);
  await confirmPayment(desk, transactionId);

  const host = await openAs(organizer);
  await host.goto(`/organizer/events/${event.id}`);
  await host.getByRole("button", { name: "Ask to cancel" }).click();
  const request = host.getByRole("dialog");
  await request
    .getByRole("textbox", { name: /Reason/ })
    .fill("The band broke up.");
  await request.getByRole("button", { name: "Ask the admin" }).click();
  await expect(
    request.getByRole("heading", { name: "The admin knows it now" }),
  ).toBeVisible();
  await request.getByRole("button", { name: "Done" }).click();
  await expect(
    host.getByRole("heading", { name: "You asked to cancel this event" }),
  ).toBeVisible();
  await expect(host.getByRole("switch", { name: "On sale" })).toBeHidden();

  await desk.goto(
    `/admin/events?view=asked&search=${encodeURIComponent(event.name)}`,
  );
  await expect(desk.getByText("Reason: The band broke up.")).toBeVisible();
  await desk.getByRole("link", { name: `Edit: ${event.name}` }).click();
  await desk.getByRole("button", { name: "Cancel event" }).click();
  const dialog = desk.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: /Reason/ })
    .fill("The band broke up.");
  await dialog.getByRole("button", { name: "Cancel for good" }).click();
  await expect(
    dialog.getByRole("link", { name: "Open payments" }),
  ).toBeVisible();

  const [booking] = await getBookings(customer);
  await buyer.goto(`/bookings/${booking.id}`);
  await expect(
    buyer.getByRole("heading", { name: "This event is cancelled" }),
  ).toBeVisible();
  await expect(buyer.getByText(/^We send ৳\s1,000 back/)).toBeVisible();
  await buyer.getByRole("link", { name: /^RSV-/ }).first().click();
  await expect(buyer.getByText("This ticket is cancelled")).toBeVisible();
});

test("a request can be rejected or taken back", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const buyer = await openAs(customer);
  await buyer.goto(`/events/${event.id}/seats`);
  await pickSeats(buyer, "A1");
  await buyer.getByRole("button", { name: "Continue" }).click();
  await buyer.waitForURL(/\/pay$/);

  const host = await openAs(organizer);
  await host.goto(`/organizer/events/${event.id}`);
  const ask = async () => {
    await host.getByRole("button", { name: "Ask to cancel" }).click();
    const dialog = host.getByRole("dialog");
    await dialog
      .getByRole("textbox", { name: /Reason/ })
      .fill("Too few people.");
    await dialog.getByRole("button", { name: "Ask the admin" }).click();
    await dialog.getByRole("button", { name: "Done" }).click();
  };
  await ask();
  await host.getByRole("button", { name: "Take it back" }).click();
  await host.getByRole("button", { name: "Yes, keep the event" }).click();
  await expect(
    host.getByRole("heading", { name: "Plans changed?" }),
  ).toBeVisible();

  await ask();
  const desk = await openAs(admin);
  await desk.goto(`/admin/events/${event.id}`);
  await desk.getByRole("button", { name: "Say no" }).click();
  const dialog = desk.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: /Reason/ })
    .fill("Many seats are sold.");
  await dialog.getByRole("button", { name: "Keep the event" }).click();
  await expect(desk.getByText("The event goes on.")).toBeVisible();
  await host.reload();
  await expect(host.getByRole("switch", { name: "On sale" })).not.toBeChecked();
});

test("money that was sent before the event was cancelled can be reported", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const buyer = await openAs(customer);
  await buyer.goto(`/events/${event.id}/seats`);
  await pickSeats(buyer, "B3");
  await buyer.getByRole("button", { name: "Continue" }).click();
  await buyer.waitForURL(/\/pay$/);

  const desk = await openAs(admin);
  await desk.goto(`/admin/events/${event.id}`);
  await desk.getByRole("button", { name: "Cancel event" }).click();
  const dialog = desk.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: /Reason/ })
    .fill("The hall is closed.");
  await dialog.getByRole("button", { name: "Cancel for good" }).click();
  await expect(dialog.getByRole("button", { name: "Done" })).toBeVisible();

  const [booking] = await getBookings(customer);
  await buyer.goto(`/bookings/${booking.id}`);
  await buyer.getByRole("link", { name: "I already paid" }).click();
  await expect(
    buyer.getByText("The event is cancelled. Do not send money now."),
  ).toBeVisible();
  await fillPayment(buyer, newTransactionId());
  await buyer.getByRole("button", { name: "I have paid" }).click();
  await expect(
    buyer.getByRole("heading", { name: "We are checking" }),
  ).toBeVisible();
  await expect(
    buyer.getByText(/An admin looks for your payment/),
  ).toBeVisible();
});
