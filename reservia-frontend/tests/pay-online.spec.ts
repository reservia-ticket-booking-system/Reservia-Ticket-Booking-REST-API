import type { Page } from "@playwright/test";
import { makeEvent } from "./support/api";
import { pickSeats } from "./support/pages";
import { expect, test } from "./support/test";
import { gateway, site } from "./setup/settings.mjs";

async function openBank(page: Page) {
  await page.getByRole("button", { name: /^Pay .* online$/ }).click();
  await page.waitForURL(`${gateway}/page/**`);
}

test("an online payment gives the tickets without an admin", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const page = await openAs(customer, `/events/${event.id}/seats`);
  await pickSeats(page, "A1", "A2");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Test mode")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Or pay with bKash by hand" })).toBeVisible();

  await openBank(page);
  await page.getByRole("button", { name: "Pay", exact: true }).click();
  await expect(page.getByRole("heading", { name: "You are in!" })).toBeVisible();
  expect(new URL(page.url()).origin).toBe(site);
  await page.getByRole("link", { name: "Show ticket" }).click();
  await expect(page.getByRole("img", { name: "Code of your ticket" })).toBeVisible();
});

test("a failed or stopped online payment can be tried again", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent();
  const page = await openAs(customer, `/events/${event.id}/seats`);
  await pickSeats(page, "B1");
  await page.getByRole("button", { name: "Continue" }).click();

  await openBank(page);
  await page.getByRole("button", { name: "Fail" }).click();
  await expect(page.getByText("The payment did not go through")).toBeVisible();

  await openBank(page);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("You stopped the payment")).toBeVisible();

  await openBank(page);
  await page.getByRole("button", { name: "Pay, but the bank is slow" }).click();
  await expect(page.getByText("We are looking for your payment")).toBeVisible();
  await expect(page.getByRole("button", { name: /online$/ })).toBeHidden();
  await page.getByRole("link", { name: "I did not pay" }).click();

  await openBank(page);
  await page.getByRole("button", { name: "Pay", exact: true }).click();
  await expect(page.getByRole("heading", { name: "You are in!" })).toBeVisible();
});

test("a made-up payment address gives nothing", async ({ request }) => {
  const path = "/api/payments/online/RSV000000000000000000000000";
  const back = await request.post(`${path}/success`, { maxRedirects: 0 });
  expect(back.status()).toBe(303);
  expect(back.headers().location).toBe("/bookings");
  expect((await request.post(`${path}/other`)).status()).toBe(404);
  expect((await request.post(`${path}/ipn`)).status()).toBe(404);
});
