import { makeEvent } from "./support/api";
import { logIn, seat } from "./support/pages";
import { expect, test } from "./support/test";
import { admin, organizer } from "./setup/settings.mjs";

test("the menu opens, closes and gives the focus back", async ({ page }) => {
  await page.goto("/");
  const opener = page.getByRole("button", { name: "Open menu" });
  const menu = page.getByRole("dialog", { name: "Menu" });

  await opener.tap();
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(opener).toBeFocused();

  await opener.tap();
  await menu.getByRole("switch", { name: "Dark mode" }).tap();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await menu.getByRole("link", { name: "Explore" }).tap();
  await expect(page).toHaveURL("/events");
  await expect(menu).toBeHidden();
});

test("an admin finds the other pages under More", async ({ page }) => {
  await logIn(page, admin);
  await page.getByRole("button", { name: "More" }).tap();
  await page
    .getByRole("dialog", { name: "Menu" })
    .getByRole("link", { name: "Audit log" })
    .tap();
  await expect(page).toHaveURL("/admin/audit");
});

test("a seat is picked with a finger", async ({ page, customer }) => {
  const event = await makeEvent();
  await logIn(page, customer, `/events/${event.id}/seats`);
  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  await expect(async () => {
    await seat(page, "A3").tap();
    await expect(seat(page, "A3")).toHaveAccessibleName(/Held by you/, {
      timeout: 1500,
    });
  }).toPass();
  const goOn = page.getByRole("button", { name: "Continue" });
  await expect(goOn).toHaveCount(1);
  await expect(goOn).toBeInViewport({ ratio: 1 });
  await expect(page.getByText(/^1 seat · ৳\s500$/)).toBeVisible();
  await goOn.tap();
  await expect(page.getByRole("heading", { name: "Pay with bKash" })).toBeVisible();
});

test("no page scrolls sideways on a small phone", async ({
  page,
  openAs,
  customer,
}) => {
  const small = { width: 360, height: 740 };
  const visits = [
    {
      page,
      paths: [
        "/",
        "/events",
        "/events/1",
        "/events/1/seats",
        "/login",
        "/register",
        "/faq",
        "/privacy",
        "/sell",
      ],
    },
    {
      page: await openAs(customer),
      paths: ["/home", "/bookings", "/tickets", "/profile", "/events/1/seats"],
    },
    {
      page: await openAs(organizer),
      paths: ["/organizer", "/organizer/events", "/organizer/scan"],
    },
    {
      page: await openAs(admin),
      paths: [
        "/admin",
        "/admin/users",
        "/admin/organizer-requests",
        "/admin/events",
        "/admin/events/1/seats",
        "/admin/locations",
        "/admin/payments",
        "/admin/audit",
      ],
    },
  ];
  await Promise.all(
    visits.map(async ({ page: view, paths }) => {
      await view.setViewportSize(small);
      for (const path of paths) {
        await view.goto(path);
        await expect(view.getByRole("heading", { level: 1 })).toBeVisible();
        const extra = await view.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(extra, path).toBeLessThanOrEqual(0);
      }
    }),
  );
});

test("the assistant fills the phone and makes room for a page", async ({
  page,
  customer,
}) => {
  const tomorrow = Date.now() + 24 * 60 * 60 * 1000;
  const { name } = await makeEvent({
    startsAt: new Date(tomorrow).toISOString(),
    endsAt: new Date(tomorrow + 60 * 60 * 1000).toISOString(),
  });
  await logIn(page, customer, "/home");
  await page.setViewportSize({ width: 360, height: 740 });
  const chat = page.getByRole("dialog", { name: "Reservia assistant" });
  await page.getByRole("button", { name: "Ask the assistant" }).tap();
  await expect
    .poll(() => chat.boundingBox())
    .toEqual({ x: 0, y: 0, width: 360, height: 740 });

  await chat
    .getByRole("textbox", { name: "Your question" })
    .fill(`Is ${name} good?`);
  await chat.getByRole("button", { name: "Send" }).tap();
  await chat.getByRole("link", { name }).tap();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(chat).toBeHidden();
});

test("the button to book is always on the screen", async ({ page }) => {
  const event = await makeEvent({ pricePerTicket: 750 });
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(`/events/${event.id}`);
  const book = page.getByRole("link", { name: "Book seats" });
  await expect(book).toBeInViewport({ ratio: 1 });
  const chat = page.getByRole("button", { name: "Ask the assistant" });
  await expect(chat).toBeVisible();
  const bottomOf = async () => {
    const box = await chat.boundingBox();
    return box ? box.y + box.height : Infinity;
  };
  const top = (await book.boundingBox())?.y ?? 0;
  await expect.poll(bottomOf).toBeLessThanOrEqual(top);
});

test("the time picker fits on a small phone", async ({ openAs }) => {
  const page = await openAs(organizer);
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/organizer/events/new");
  await page.getByLabel("Starts", { exact: true }).tap();
  const picker = page.getByRole("dialog", { name: "Starts" });
  const fits = async () => {
    const box = await picker.boundingBox();
    return box !== null && box.x >= 0 && box.x + box.width <= 360 && box.height;
  };
  await expect.poll(fits).toBeLessThanOrEqual(640);
  await picker.getByRole("button", { name: "Next month" }).tap();
  await picker.locator("[data-day]").first().tap();
  await expect(picker.getByRole("group", { name: "Hour" })).toBeVisible();
  await expect.poll(fits).toBeLessThanOrEqual(640);
});

test("the dialog for a new date fits on a small phone", async ({ openAs }) => {
  const event = await makeEvent();
  const page = await openAs(organizer);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`/organizer/events/${event.id}`);
  await page.getByRole("button", { name: "Move the date" }).tap();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const reach = () =>
    dialog.evaluate((box) => {
      const parts = [box, ...box.querySelectorAll("button, input")];
      return Math.max(
        ...parts.map((part) => part.getBoundingClientRect().right),
      );
    });
  await expect.poll(reach).toBeLessThanOrEqual(360);
});
