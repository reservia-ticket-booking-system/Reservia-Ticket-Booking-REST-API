import { makeEvent } from "./support/api";
import { expect, test } from "./support/test";

test("a filtered list keeps its filters when the link is shared", async ({
  page,
  browser,
}) => {
  await page.goto("/events");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Bus", exact: true })
    .click();
  await expect(page).toHaveURL(/type=bus/);
  await page.getByRole("searchbox", { name: "Event name" }).fill("Express");
  await page.getByRole("searchbox", { name: "Event name" }).press("Enter");
  await expect(page).toHaveURL(/search=Express/);
  await expect(page.getByRole("link", { name: "Cox's Bazar Express" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Night Coach/ })).toBeHidden();

  const friend = await browser.newPage();
  await friend.goto(page.url());
  await expect(friend.getByRole("searchbox", { name: "Event name" })).toHaveValue("Express");
  await expect(friend.getByRole("link", { name: "Cox's Bazar Express" })).toBeVisible();
  await expect(friend.getByRole("link", { name: /Night Coach/ })).toBeHidden();
  await friend.close();
});

test("days are picked in the calendar and can be taken away", async ({ page }) => {
  await page.goto("/events");
  await page.getByLabel("From", { exact: true }).click();
  const first = page.getByRole("dialog", { name: "From" });
  await expect(
    first.getByRole("button", { name: "Month before" }),
  ).toBeDisabled();
  await first.getByRole("button", { name: "Next month" }).click();
  await first.getByRole("button", { name: "Next month" }).click();
  await first.locator('[data-day$="-15"]').click();
  await expect(first).toBeHidden();

  await page.getByLabel("To", { exact: true }).click();
  const last = page.getByRole("dialog", { name: "To" });
  await expect(last.locator('[data-day$="-14"]')).toBeDisabled();
  await last.locator('[data-day$="-20"]').click();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/from=\d{4}-\d\d-15.*to=\d{4}-\d\d-20/);

  await page.getByLabel("From", { exact: true }).click();
  await first.getByRole("button", { name: "Any day" }).click();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).not.toHaveURL(/from=/);
});

test("the price fields say which way they work", async ({ page }) => {
  await page.goto("/events");
  await page.getByLabel("Price from, ৳").fill("900");
  await page.getByLabel("Price up to, ৳").fill("100");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText(/“Price from” is higher/)).toBeVisible();
});

test("an event page shows place, price and free seats", async ({ page }) => {
  const event = await makeEvent({ pricePerTicket: 750, capacity: 12 });
  await page.goto(`/events/${event.id}`);
  await expect(page).toHaveTitle(`${event.name} | Reservia`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(event.name);
  await expect(page.getByText("12 of 12 seats are free")).toBeVisible();
  await expect(page.getByText(/৳\s750/).first()).toBeVisible();
});

test("the privacy page is one click away", async ({ page }) => {
  await page.goto("/register");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Privacy" })
    .click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy");
  await expect(page.getByText(/your question goes to Google/)).toBeVisible();

  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Footer" })
    .getByRole("link", { name: "Privacy" })
    .click();
  await expect(page).toHaveURL(/\/privacy$/);
});

test("a page that does not exist says so", async ({ page }) => {
  const answer = await page.goto("/no-such-page");
  expect(answer?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();

  await page.goto("/events/99999999");
  await expect(page.getByRole("heading", { name: "Event not found" })).toBeVisible();
});

test("the colour mode is kept after a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-theme", "light");
  await page
    .getByRole("button", { name: "Switch between light and dark mode" })
    .click();
  await expect(root).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "dark");
});

test("the seat map on the first page can be tried without an account", async ({
  page,
}) => {
  await page.goto("/");
  const free = page.getByRole("button", { name: /^Seat .*Available/ });
  await expect(page.getByText("2 of 4 seats")).toBeVisible();
  for (let picks = 0; picks < 3; picks++) await free.first().click();
  await expect(page.getByText("4 of 4 seats")).toBeVisible();
});
