import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { googleScript } from "@/lib/google-button";
import { readMail, unique } from "./support/api";
import { answerAsGoogle } from "./support/google";
import { fillLogin } from "./support/pages";
import { expect, test } from "./support/test";
import { googleClientId, site, siteWithGoogle } from "./setup/settings.mjs";

test.use({ baseURL: siteWithGoogle });

function newPerson() {
  const name = unique("Nadia");
  const email = `${name.replace(" ", ".").toLowerCase()}@gmail.com`;
  return { sub: randomUUID(), email, name };
}

function googleButton(page: Page) {
  return page.getByRole("button", { name: "Sign in with Google" });
}

test("a new customer comes in with Google and later finds the same account", async ({
  page,
  context,
}) => {
  const person = newPerson();
  await answerAsGoogle(page, person);

  await page.goto("/login?next=/profile");
  await googleButton(page).click();
  await page.waitForURL("**/profile");
  const name = page.getByRole("textbox", { name: "Full name" });
  await expect(name).toHaveValue(person.name);
  await readMail(person.email, /welcome/i);

  await name.fill("Nadia Rahman");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await context.clearCookies();
  await page.goto("/login");
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.waitForURL("**/register");
  await googleButton(page).click();
  await page.waitForURL("**/home");
  await page.goto("/profile");
  await expect(name).toHaveValue("Nadia Rahman");
});

test("Google does not open an account that has a password", async ({
  page,
  customer,
}) => {
  await answerAsGoogle(page, { ...newPerson(), email: customer.email });
  await page.goto("/login");
  await googleButton(page).click();
  await expect(page.getByText("This email already has an account")).toBeVisible();

  await fillLogin(page, customer);
  await page.waitForURL("**/home");
});

test("a login made for another website is refused", async ({ page }) => {
  await answerAsGoogle(page, { ...newPerson(), aud: `other-${googleClientId}` });
  await page.goto("/login");
  await googleButton(page).click();
  await expect(page.getByText("Google login did not work")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("the password still works when Google cannot be reached", async ({
  page,
  customer,
}) => {
  await page.route(googleScript, (route) => route.abort());
  await page.goto("/login");
  await expect(page.getByText("or", { exact: true })).toHaveCount(0);
  await fillLogin(page, customer);
  await page.waitForURL("**/home");
});

test("nothing comes from Google when it is not set up", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith(site)) asked.push(request.url());
  });
  for (const path of ["/login", "/register"]) {
    await page.goto(`${site}${path}`, { waitUntil: "networkidle" });
    await expect(page.getByText("or", { exact: true })).toHaveCount(0);
  }
  expect(asked).toEqual([]);
});
