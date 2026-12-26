import {
  makeCustomer,
  readEmailCode,
  readMail,
  unique,
} from "./support/api";
import { fillLogin, logIn } from "./support/pages";
import { expect, test } from "./support/test";
import { organizer } from "./setup/settings.mjs";

test("a new customer types the code from the mail and stays logged in", async ({
  page,
}) => {
  const name = unique("Nadia");
  const email = `${name.replace(" ", ".").toLowerCase()}@reservia.test`;

  await page.goto("/register");
  await page.getByRole("textbox", { name: "Full name" }).fill(name);
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Nadia@1234");
  await page.getByRole("button", { name: "Create account" }).click();

  await page.waitForURL("**/verify");
  await page
    .getByRole("textbox", { name: "6-digit code" })
    .fill(await readEmailCode(email));
  await page.getByRole("button", { name: "Confirm" }).click();

  await page.waitForURL("**/home");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Nadia");
});

test("a typed password is gone after leaving the page", async ({ page }) => {
  await page.goto("/register");
  const password = page.getByRole("textbox", { name: "Password", exact: true });
  await password.fill("Guest@1234");
  await page.getByRole("main").getByRole("link", { name: "Log in" }).click();
  await page.waitForURL("**/login");
  await page.goBack();
  await expect(password).toBeVisible();
  await expect(password).toHaveValue("");
});

test("a wrong code does not open the account", async ({ page }) => {
  const name = unique("Rafi");
  const email = `${name.replace(" ", ".").toLowerCase()}@reservia.test`;

  await page.goto("/register");
  await page.getByRole("textbox", { name: "Full name" }).fill(name);
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText(/^Still missing:/)).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill("Rafi@12345");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/verify");

  const code = await readEmailCode(email);
  const wrong = code === "111111" ? "222222" : "111111";
  await page.getByRole("textbox", { name: "6-digit code" }).fill(wrong);
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("The code is wrong or too old")).toBeVisible();
});

test("too many wrong passwords close the login", async ({ page, customer }) => {
  await page.goto("/login");
  await fillLogin(page, { ...customer, password: "Wrong@1234" });
  await expect(page.getByText("Email or password is wrong")).toBeVisible();

  const closed = page.getByText("Too many wrong passwords");
  await expect(async () => {
    await fillLogin(page, { ...customer, password: "Wrong@1234" });
    await expect(closed).toBeVisible({ timeout: 1500 });
  }).toPass();

  await fillLogin(page, customer);
  await expect(closed).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("a forgotten password is changed with the link from the mail", async ({
  page,
  customer,
}) => {
  await page.goto("/forgot-password");
  await page.getByRole("textbox", { name: "Email" }).fill(customer.email);
  await page.getByRole("button", { name: "Send link" }).click();
  await expect(page.getByText("Look in your mail")).toBeVisible();

  const mail = await readMail(customer.email, /password/i);
  const link = /http:\/\/localhost:\d+\/reset-password\?token=[\w-]+/.exec(
    mail.text,
  )?.[0];
  expect(link).toBeDefined();

  const password = "Changed@1234";
  await page.goto(link!);
  await page.getByLabel("New password").fill(password);
  await page.getByLabel("Same password again").fill(password);
  await page.getByRole("button", { name: "Save password" }).click();
  await page.waitForURL(/\/login/);

  await fillLogin(page, customer);
  await expect(page.getByText("Email or password is wrong")).toBeVisible();
  await fillLogin(page, { ...customer, password });
  await page.waitForURL("**/home");

  await page.context().clearCookies();
  await page.goto(link!);
  await page.getByLabel("New password").fill("Again@12345");
  await page.getByLabel("Same password again").fill("Again@12345");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("This link is too old")).toBeVisible();
});

test("login goes back to the page that was asked for", async ({
  page,
  customer,
}) => {
  await page.goto("/bookings?status=confirmed");
  await expect(page).toHaveURL(/\/login\?next=/);
  await fillLogin(page, customer);
  await expect(page).toHaveURL("/bookings?status=confirmed");
});

test("login never leads to another website", async ({ openAs, customer }) => {
  const traps = [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/.//evil.example",
    "javascript:alert(1)",
    "/admin",
  ];
  for (const trap of traps) {
    const page = await openAs(customer, trap);
    await expect(page, trap).toHaveURL("/home");
    await page.close();
  }
});

test("logging out closes the pages of the account", async ({ page }) => {
  await logIn(page, await makeCustomer());
  await page.goto("/profile");
  await page.getByRole("button", { name: "Log out here" }).click();
  await expect(page.getByRole("link", { name: "Log in" }).first()).toBeVisible();

  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login\?next=%2Fprofile/);
});

test("a login before the page is ready still opens the right page", async ({
  page,
}) => {
  await page.addInitScript((person) => {
    const watch = new MutationObserver(() => {
      const button = document.querySelector<HTMLButtonElement>(
        "main form button[type=submit]",
      );
      if (!button?.form) return;
      watch.disconnect();
      const fields = button.form.elements;
      (fields.namedItem("email") as HTMLInputElement).value = person.email;
      (fields.namedItem("password") as HTMLInputElement).value =
        person.password;
      button.click();
    });
    watch.observe(document, { childList: true, subtree: true });
  }, organizer);
  await page.goto("/login?next=%2Forganizer%2Fscan");
  await expect(page).toHaveURL("/organizer/scan");
});
