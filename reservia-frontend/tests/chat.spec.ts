import type { Page } from "@playwright/test";
import { makeEvent, unique } from "./support/api";
import { pickSeats } from "./support/pages";
import { expect, test } from "./support/test";
import { organizer, questionsPerDay } from "./setup/settings.mjs";

const opener = (page: Page) =>
  page.getByRole("button", { name: "Ask the assistant" });
const chat = (page: Page) =>
  page.getByRole("dialog", { name: "Reservia assistant" });

async function ask(page: Page, question: string) {
  const field = chat(page).getByRole("textbox", { name: "Your question" });
  await field.fill(question);
  await field.press("Enter");
}

test("a visitor asks, opens an event and goes on talking", async ({ page }) => {
  await page.goto("/");
  await opener(page).click();
  await expect(chat(page).getByText("Google’s AI writes the answers.")).toBeVisible();
  await expect(
    chat(page).getByRole("button", { name: "Where is my ticket?" }),
  ).toHaveCount(0);

  await ask(page, "Tell me about midnight premiere");
  await chat(page).getByRole("link", { name: "Midnight Premiere" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Midnight Premiere" }),
  ).toBeVisible();

  await expect(chat(page)).toBeVisible();
  await ask(page, "What did I say before?");
  await expect(
    chat(page).getByText("Before that you asked: Tell me about midnight premiere"),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(chat(page)).toBeHidden();
  await expect(opener(page)).toBeFocused();
});

test("a customer asks about the own booking and leaves nothing behind", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent({ pricePerTicket: 0 });
  const page = await openAs(customer, `/events/${event.id}/seats`);
  await expect(opener(page)).toHaveCount(0);
  await pickSeats(page, "A1");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Get the tickets" }).click();
  await expect(page.getByRole("link", { name: "Show ticket" })).toBeVisible();

  await page.goto("/home");
  await opener(page).click();
  await expect(chat(page).getByText("It sees your newest bookings")).toBeVisible();
  await chat(page).getByRole("button", { name: "Where is my ticket?" }).click();
  await expect(chat(page).getByText(/Booking \d+ is ready/)).toBeVisible();
  await chat(page).getByRole("link", { name: "My tickets" }).click();
  await expect(page).toHaveURL("/tickets");
  await expect(chat(page).getByText(/Booking \d+ is ready/)).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await page.waitForURL("/");
  await expect(chat(page)).toBeHidden();
  await opener(page).click();
  await expect(chat(page).getByText("Hi! I can find events")).toBeVisible();
  await expect(chat(page).getByText(/Booking \d+ is ready/)).toHaveCount(0);
});

test("a question can be sent again when the assistant is busy", async ({
  openAs,
  customer,
}) => {
  const question = unique("Are you busy");
  const page = await openAs(customer, "/home");
  await opener(page).click();
  await ask(page, question);
  await expect(chat(page).getByText("The assistant is busy")).toBeVisible();
  await chat(page).getByRole("button", { name: "Try again" }).click();
  await expect(chat(page).getByText(`You asked: ${question}`)).toBeVisible();
  await expect(chat(page).getByText("The assistant is busy")).toHaveCount(0);
});

test("the assistant says when the questions of the day are used up", async ({
  openAs,
  customer,
}) => {
  const page = await openAs(customer, "/home");
  await opener(page).click();
  for (let left = questionsPerDay - 1; left >= 0; left--) {
    await ask(page, `Number ${left}`);
    await expect(chat(page).getByText(`You asked: Number ${left}`)).toBeVisible();
  }
  await expect(chat(page).getByText("0 questions left today")).toBeVisible();
  await ask(page, "One more");
  await expect(chat(page).getByText("No questions left for today")).toBeVisible();
  await expect(chat(page).getByRole("button", { name: "Try again" })).toHaveCount(0);
});

test("only customers and visitors see the assistant", async ({ page, openAs }) => {
  const staff = await openAs(organizer, "/organizer");
  await staff.goto("/events");
  await expect(staff.getByText(/^Profile of/)).toBeAttached();
  await expect(opener(staff)).toHaveCount(0);

  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
  await expect(opener(page)).toHaveCount(0);
});
