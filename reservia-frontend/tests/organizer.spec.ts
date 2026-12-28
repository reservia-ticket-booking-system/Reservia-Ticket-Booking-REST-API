import { callBackend, getToken, makeEvent, unique } from "./support/api";
import { pickSeats, pickTime, seat } from "./support/pages";
import { expect, test } from "./support/test";
import { organizer } from "./setup/settings.mjs";

function inDays(days: number) {
  const inDhaka = Date.now() + 6 * 3_600_000 + days * 86_400_000;
  return new Date(inDhaka).toISOString().slice(0, 10);
}

test("a new event is on the website at once and can be booked", async ({
  openAs,
  customer,
}) => {
  const name = unique("Opening night");
  const page = await openAs(organizer, "/organizer/events/new");
  await page.getByRole("radio", { name: "Movie" }).check({ force: true });
  await page.getByRole("textbox", { name: "Event name" }).fill(name);
  await page.getByRole("combobox", { name: "Location" }).selectOption({ index: 1 });
  await page.getByRole("textbox", { name: "Seats", exact: true }).fill("30");
  await page.getByRole("textbox", { name: "Seats in a row" }).fill("10");
  await page.getByRole("textbox", { name: "Price in taka" }).fill("350");
  await page.getByRole("button", { name: "Open the sale" }).click();
  await expect(page.getByText("Pick a date and a time.")).toHaveCount(2);

  const done = page.getByRole("button", { name: "Done" });
  await pickTime(page, "Starts", inDays(5), ["10", "30", "PM"]);
  await done.click();
  await expect(page.getByText(/, 10:30 PM$/)).toBeVisible();
  const ends = await pickTime(page, "Ends", inDays(5), ["9", "00", "PM"]);
  await expect(ends.getByText("The end must be after the start.")).toBeVisible();
  await expect(done).toBeDisabled();
  await page.keyboard.press("Escape");
  await pickTime(page, "Ends", inDays(6), ["8", "00", "AM"]);
  await done.click();
  await expect(page.getByText("Takes 9 hours 30 minutes")).toBeVisible();
  await expect(page.getByText("It ends on the next day.")).toBeVisible();
  await page.getByRole("button", { name: "Open the sale" }).click();
  await page.waitForURL(/\/organizer\/events\/\d+\/seats/);
  await expect(page.getByText(`${name} · 30 seats`)).toBeVisible();

  const visitor = await openAs(
    customer,
    `/events?search=${encodeURIComponent(name)}`,
  );
  await visitor.getByRole("link", { name }).click();
  await expect(visitor.getByText("30 of 30 seats are free")).toBeVisible();
  await expect(
    visitor.getByText(/^10:30 PM to \w{3}, \d+ \w+, 8:00 AM$/),
  ).toBeVisible();
  const eventId = new URL(visitor.url()).pathname.split("/").pop();
  await visitor.goto(`/events/${eventId}/seats`);
  await pickSeats(visitor, "C10");
});

test("days that are over cannot be picked and the keyboard works", async ({
  openAs,
}) => {
  const page = await openAs(organizer, "/organizer/events/new");
  await page.getByLabel("Starts", { exact: true }).press("Enter");
  const picker = page.getByRole("dialog", { name: "Starts" });
  const today = picker.locator(`[data-day="${inDays(0)}"]`);
  await expect(today).toBeFocused();
  await expect(picker.getByRole("button", { name: "Month before" })).toBeDisabled();
  if (!inDays(0).endsWith("-01")) {
    await expect(picker.locator(`[data-day="${inDays(-1)}"]`)).toBeDisabled();
  }

  await page.keyboard.press("ArrowLeft");
  await expect(today).toBeFocused();
  for (let step = 0; step < 5; step += 1) await page.keyboard.press("ArrowDown");
  await expect(picker.locator(`[data-day="${inDays(35)}"]`)).toBeFocused();
  await page.keyboard.press("Enter");
  await picker.getByRole("button", { name: "7", exact: true }).click();
  await picker.getByRole("textbox", { name: "Other minute" }).fill("48");
  await expect(picker.getByRole("button", { name: "Done" })).toBeDisabled();
  await picker.getByRole("button", { name: /^AM/ }).click();
  await expect(picker.getByText(/day morning$/)).toBeVisible();
  await picker.getByRole("button", { name: "Done" }).click();
  await expect(page.locator('input[name="startsAt"]')).toHaveValue(
    `${inDays(35)}T07:48`,
  );
  await expect(page.getByLabel("Starts", { exact: true })).toBeFocused();
});

test("a blocked seat is closed for customers", async ({ openAs, customer }) => {
  const event = await makeEvent();
  const buyer = await openAs(customer, `/events/${event.id}/seats`);
  await expect(buyer.getByText("Live", { exact: true })).toBeVisible();

  const page = await openAs(organizer, `/organizer/events/${event.id}/seats`);
  await seat(page, "A2").click();
  await page.getByRole("button", { name: "Block", exact: true }).click();
  await expect(seat(page, "A2")).toHaveAccessibleName(/Blocked/);
  await expect(seat(buyer, "A2")).toHaveAccessibleName(/Blocked/);

  await seat(page, "A2").click();
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await expect(seat(buyer, "A2")).toHaveAccessibleName(/Available/);
});

test("a whole hall is blocked at once, but not a held seat", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent({ capacity: 120 });
  const buyer = await openAs(customer, `/events/${event.id}/seats`);
  await pickSeats(buyer, "A1");

  const page = await openAs(organizer, `/organizer/events/${event.id}/seats`);
  const many = page.getByRole("combobox", { name: "Choose many seats" });
  await many.selectOption("Every seat");
  await expect(page.getByText(/^119 seats chosen: A2, .* and 107 more\./)).toBeVisible();
  await expect(page.getByText("You can delete up to 50 at once.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete" })).toBeDisabled();

  await page.getByRole("button", { name: "Block", exact: true }).click();
  await expect(page.getByText("119 seats are blocked.")).toBeVisible();
  await expect(seat(buyer, "L10")).toHaveAccessibleName(/Blocked/);
  await expect(seat(buyer, "A1")).toHaveAccessibleName(/Held by you/);

  await many.selectOption("Every seat");
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await expect(page.getByText("119 seats are open.")).toBeVisible();
});

test("an event that is off sale cannot be booked", async ({ openAs, customer }) => {
  const event = await makeEvent();
  const page = await openAs(
    organizer,
    `/organizer/events?search=${encodeURIComponent(event.name)}`,
  );
  const onSale = page.getByRole("switch", { name: `${event.name} is on sale` });
  await expect(onSale).toBeChecked();
  await onSale.click();
  await expect(onSale).not.toBeChecked();
  await expect(onSale).not.toHaveAttribute("aria-busy");

  const buyer = await openAs(customer, `/events/${event.id}/seats`);
  await expect(buyer.getByRole("heading", { name: "Not on sale" })).toBeVisible();
});

test("a moved event stays at its new place and keeps a long text", async ({
  openAs,
}) => {
  const name = unique("Second hall");
  await callBackend("/locations", {
    method: "POST",
    token: await getToken(organizer),
    body: { name, city: "Dhaka", address: "Mirpur 10, Dhaka" },
  });
  const event = await makeEvent();
  const page = await openAs(organizer, `/organizer/events/${event.id}`);
  const place = page.getByRole("combobox", { name: "Location" });
  const save = page.getByRole("button", { name: "Save", exact: true });
  const text = page.getByRole("textbox", { name: "Description" });
  const long = "A line of fifty letters, which is exactly as long.\n".repeat(58);
  await place.selectOption({ label: `${name}, Dhaka` });
  await text.fill(long + "a".repeat(3000 - long.length));
  await save.click();
  await expect(page.getByText("Saved", { exact: false }).first()).toBeVisible();
  await expect(place.locator("option:checked")).toHaveText(`${name}, Dhaka`);

  const newName = unique("Better name");
  await page.getByRole("textbox", { name: "Event name" }).fill(newName);
  await save.click();
  await expect(page.getByRole("heading", { name: newName })).toBeVisible();
  const saved = await callBackend<{ location: { name: string } }>(
    `/resources/${event.id}`,
  );
  expect(saved.location.name).toBe(name);
});

test("the seat map keeps its place for the keyboard after a delete", async ({
  openAs,
}) => {
  const event = await makeEvent();
  const page = await openAs(organizer, `/organizer/events/${event.id}/seats`);
  await seat(page, "B10").click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(seat(page, "B10")).toHaveCount(0);
  await expect(page.locator('[data-seat][tabindex="0"]')).toHaveCount(1);
});

test("a new location can be used for an event", async ({ openAs }) => {
  const name = unique("Test hall");
  const page = await openAs(organizer, "/organizer/locations");
  await page.getByRole("textbox", { name: "Name", exact: true }).fill(name);
  await page.getByRole("combobox", { name: "City" }).fill("Sylhet");
  await page.getByRole("textbox", { name: "Address" }).fill("Zindabazar, Sylhet");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`${name} is saved.`)).toBeVisible();

  await page.goto("/organizer/events/new");
  await expect(
    page.getByRole("combobox", { name: "Location" }).getByRole("option", { name }),
  ).toBeAttached();
});
