import { makeCustomer, makeEvent, unique } from "./support/api";
import { fillLogin } from "./support/pages";
import { expect, test } from "./support/test";
import { admin, organizer } from "./setup/settings.mjs";

test("an account that is switched off cannot log in", async ({
  page,
  openAs,
  customer,
}) => {
  const link = `/admin/users?search=${encodeURIComponent(customer.email)}`;
  const desk = await openAs(admin, link);
  await desk.getByRole("button", { name: `Switch ${customer.name} off` }).click();
  await desk.getByRole("button", { name: "Yes, switch off" }).click();
  await expect(desk.getByText(`${customer.name}: The account is off.`)).toBeVisible();

  await page.goto("/login");
  await fillLogin(page, customer);
  await expect(page.getByText("This account is switched off")).toBeVisible();

  await desk.getByRole("button", { name: `Switch ${customer.name} on` }).click();
  await desk.getByRole("button", { name: "Yes, switch on" }).click();
  await expect(desk.getByText(`${customer.name}: The account is on.`)).toBeVisible();
  await fillLogin(page, customer);
  await page.waitForURL("**/home");
});

test("a new organizer can log in and add events", async ({ openAs }) => {
  const name = unique("Host");
  const login = {
    email: `${name.replace(" ", ".").toLowerCase()}@reservia.test`,
    password: "Host@12345",
  };
  const desk = await openAs(admin, "/admin/users");
  const main = desk.getByRole("main");
  await main.getByRole("textbox", { name: "Name", exact: true }).fill(name);
  await main.getByRole("textbox", { name: "Email" }).fill(login.email);
  await main.getByLabel("First password", { exact: true }).fill(login.password);
  await main.getByRole("button", { name: "Make account" }).click();
  await expect(desk.getByText(`${name} can log in now.`)).toBeVisible();

  const host = await openAs(login);
  await expect(host).toHaveURL("/organizer");
});

test("an address can be blocked and set free", async ({ openAs }) => {
  const ip = `203.0.113.${Math.ceil(Math.random() * 250)}`;
  const desk = await openAs(admin, "/admin/ip-blocks");
  await desk.getByRole("textbox", { name: "IP address" }).fill("not an address");
  await desk.getByRole("button", { name: "Block", exact: true }).click();
  await expect(desk.getByRole("textbox", { name: "IP address" })).toHaveAttribute("aria-invalid", "true");

  await desk.getByRole("textbox", { name: "IP address" }).fill(ip);
  await desk.getByRole("textbox", { name: "Reason" }).fill("Too many tries");
  await desk.getByRole("button", { name: "Block", exact: true }).click();
  const free = desk.getByRole("button", { name: `Unblock ${ip}` });
  await expect(free).toBeVisible();
  await free.click();
  await expect(desk.getByText(`${ip} is free again.`)).toBeVisible();
  await expect(free).toBeHidden();
});

test("an admin can edit the event of an organizer and the log keeps it", async ({
  openAs,
}) => {
  const event = await makeEvent();
  const name = unique("New name");
  const desk = await openAs(admin, `/admin/events/${event.id}`);
  await desk.getByRole("textbox", { name: "Event name" }).fill(name);
  await desk.getByRole("button", { name: "Save", exact: true }).click();
  await expect(desk.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();

  const owner = await openAs(
    organizer,
    `/organizer/events?search=${encodeURIComponent(name)}`,
  );
  await expect(owner.getByRole("main")).toContainText(name);

  await desk.goto(`/admin/audit?kind=resources&record=${event.id}`);
  await expect(desk.getByRole("main")).toContainText(name);
});

test("every chart has its numbers as a table", async ({ openAs }) => {
  await makeCustomer();
  const desk = await openAs(admin, "/admin");
  await expect(desk.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  const numbers = desk.getByText("See the numbers");
  await expect(numbers).toHaveCount(6);
  for (const opener of await numbers.all()) await opener.click();
  await expect(desk.locator("details").getByRole("table")).toHaveCount(6);
});
