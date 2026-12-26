import { callBackend, readMail, unique } from "./support/api";
import { fillLogin, logIn } from "./support/pages";
import { expect, test } from "./support/test";
import { admin, organizer } from "./setup/settings.mjs";

test("a customer applies, an admin says yes, and the sale can start", async ({
  page,
  openAs,
  customer,
}) => {
  const name = unique("Live group");
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "For organizers" })
    .click();
  await expect(page).toHaveURL("/sell");
  await expect(page.getByRole("link", { name: "Apply now" })).toHaveAttribute(
    "href",
    "/register?next=%2Fsell",
  );
  await page.getByRole("link", { name: "I have an account" }).click();
  await page.waitForURL("**/login?next=%2Fsell");
  await fillLogin(page, customer);
  await page.waitForURL("**/sell");

  await page.getByRole("textbox", { name: "Your organization" }).fill(name);
  await page.getByRole("textbox", { name: "Phone" }).fill("12345");
  await page
    .getByRole("combobox", { name: "Kind of events" })
    .selectOption("seminar");
  await page.getByRole("textbox", { name: "About your events" }).fill("Talks");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByRole("textbox", { name: "Phone" })).toBeFocused();
  await expect(
    page.getByRole("combobox", { name: "Kind of events" }),
  ).toHaveValue("seminar");
  await page.getByRole("textbox", { name: "Phone" }).fill("01711223344");
  await page
    .getByRole("textbox", { name: "About your events" })
    .fill("Talks about work and study, every month in Dhaka.");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("We have your request")).toBeVisible();
  const alert = await readMail(admin.email, new RegExp(name));
  expect(alert.text).toContain("/admin/organizer-requests");

  const desk = await openAs(admin, "/admin/organizer-requests?status=pending");
  const row = desk.getByRole("listitem").filter({ hasText: name });
  await expect(row).toContainText("Seminar");
  await row.getByRole("button", { name: "Approve" }).click();
  await desk.getByRole("button", { name: "Yes, approve" }).click();
  await expect(
    desk.getByText("Approved. The new organizer gets a mail."),
  ).toBeVisible();
  await expect(row).toBeHidden();
  await readMail(customer.email, /You are an organizer/);

  await page.reload();
  await page.waitForURL("**/login?reason=ended");
  await fillLogin(page, customer);
  await page.waitForURL("**/organizer");
  await page.goto("/sell");
  await expect(page).toHaveURL("/organizer");
});

test("a rejected customer reads why and applies again", async ({
  page,
  openAs,
  customer,
}) => {
  const organizationName = unique("Bus line");
  await callBackend("/organizer-requests", {
    method: "POST",
    token: customer.token,
    body: {
      organizationName,
      phoneNumber: "01711223344",
      eventType: "bus",
      description: "Night buses from Dhaka to the sea.",
    },
  });
  const desk = await openAs(admin, "/admin/organizer-requests");
  const row = desk.getByRole("listitem").filter({ hasText: organizationName });
  await row.getByRole("button", { name: "Reject" }).click();
  await desk.getByRole("button", { name: "Reject request" }).click();
  const reason = desk.getByRole("textbox", { name: "Reason" });
  await expect(reason).toHaveAttribute("aria-invalid", "true");
  await reason.fill("Please write the route too");
  await desk.getByRole("button", { name: "Reject request" }).click();
  await expect(row).toContainText("Rejected");
  await expect(row).toContainText("Please write the route too");

  await logIn(page, customer, "/sell");
  await expect(page.getByText("Please write the route too")).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Your organization" }),
  ).toHaveValue(organizationName);
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("We have your request")).toBeVisible();
});

test("the page for organizers knows who is looking", async ({
  page,
  openAs,
}) => {
  await page.goto("/register");
  await page.getByRole("link", { name: "Apply as an organizer" }).click();
  await expect(page).toHaveURL("/sell");

  const host = await openAs(organizer, "/sell");
  await expect(host).toHaveURL("/organizer");
  const desk = await openAs(admin, "/sell");
  await expect(desk.getByText("You are an admin")).toBeVisible();
});
