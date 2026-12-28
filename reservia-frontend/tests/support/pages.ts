import { expect, type Page } from "@playwright/test";
import { unique, type Login } from "./api";

export async function fillLogin(page: Page, { email, password }: Login) {
  const form = page.getByRole("main");
  await form.getByRole("textbox", { name: "Email" }).fill(email);
  await form.getByLabel("Password", { exact: true }).fill(password);
  await form.getByRole("button", { name: "Log in" }).click();
}

export async function logIn(page: Page, person: Login, next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await fillLogin(page, person);
  await page.waitForURL((url) => url.pathname !== "/login");
}

export function seat(page: Page, name: string) {
  return page.getByRole("button", { name: new RegExp(`^Seat ${name},`) });
}

export async function pickSeats(page: Page, ...names: string[]) {
  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  for (const name of names) {
    await seat(page, name).click();
    await expect(seat(page, name)).toHaveAccessibleName(/Held by you/);
  }
}

export async function pickTime(
  page: Page,
  label: string,
  day: string,
  [hour, minute, half]: [string, string, "AM" | "PM"],
) {
  await page.getByLabel(label, { exact: true }).click();
  const picker = page.getByRole("dialog", { name: label });
  const button = picker.locator(`[data-day="${day}"]`);
  const month = picker.getByRole("button", { name: "Next month" });
  await expect(month).toBeVisible();
  while ((await button.count()) === 0) await month.click();
  await button.click();
  const press = (group: string, name: string | RegExp) =>
    picker
      .getByRole("group", { name: group })
      .getByRole("button", { name, exact: true })
      .click();
  await press("Hour", hour);
  await press("Minute", minute);
  await press("AM or PM", new RegExp(`^${half}`));
  return picker;
}

export function newTransactionId() {
  return unique("T").replace(/\W/g, "").toUpperCase();
}

export async function fillPayment(page: Page, transactionId: string) {
  await page
    .getByRole("textbox", { name: "Transaction ID" })
    .fill(transactionId);
  await page
    .getByRole("textbox", { name: "Number you paid from" })
    .fill("01712345678");
}

export async function payFor(page: Page, ...seats: string[]) {
  const transactionId = newTransactionId();
  await pickSeats(page, ...seats);
  await page.getByRole("button", { name: "Continue" }).click();
  await fillPayment(page, transactionId);
  await page.getByRole("button", { name: "I have paid" }).click();
  await expect(
    page.getByRole("heading", { name: "We are checking" }),
  ).toBeVisible();
  return transactionId;
}
