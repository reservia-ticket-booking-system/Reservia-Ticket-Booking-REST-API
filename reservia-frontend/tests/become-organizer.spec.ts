import { callBackend, readEmailCode, readMail, unique } from "./support/api";
import { fillLogin, logIn } from "./support/pages";
import { expect, test } from "./support/test";
import { admin, organizer } from "./setup/settings.mjs";

const password = "Group@1234";

function newGroup(word: string) {
  const name = unique(word);
  return {
    name,
    email: `${name.replace(/ /g, ".").toLowerCase()}@reservia.test`,
  };
}

async function applyAs({ name, email }: { name: string; email: string }) {
  await callBackend("/organizer-requests", {
    method: "POST",
    body: {
      organizationName: name,
      email,
      phoneNumber: "01711223344",
      description: "Night buses from Dhaka to the sea.",
    },
  });
  await callBackend("/organizer-requests/confirm", {
    method: "POST",
    body: { email, code: await readEmailCode(email) },
  });
}

test("an organizer applies without a login, gets a yes and starts", async ({
  page,
  openAs,
}) => {
  const { name, email } = newGroup("Live group");
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "For organizers" })
    .click();
  await expect(page).toHaveURL("/sell");

  const box = (label: string) => page.getByRole("textbox", { name: label });
  await box("Organization").fill(name);
  await box("Email").fill(`wrong.${email}`);
  await box("Phone").fill("12345");
  await box("What do you organize?").fill("Talks about work, every month.");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(box("Phone")).toBeFocused();
  await box("Phone").fill("01711223344");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText(`wrong.${email}`)).toBeVisible();

  await page.getByRole("button", { name: "Wrong email? Change it" }).click();
  await expect(box("Organization")).toHaveValue(name);
  await box("Email").fill(email);
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await page.reload();
  await box("6-digit code").fill(await readEmailCode(email));
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("We have your request")).toBeVisible();
  const alert = await readMail(admin.email, new RegExp(name));
  expect(alert.text).toContain("/admin/organizer-requests");

  const desk = await openAs(admin, "/admin/organizer-requests?status=pending");
  const row = desk.getByRole("listitem").filter({ hasText: name });
  await expect(row).toContainText(email);
  await row.getByRole("button", { name: "Approve" }).click();
  await desk.getByRole("button", { name: "Yes, approve" }).click();
  await expect(desk.getByText(/^Approved\./)).toBeVisible();
  await expect(row).toBeHidden();

  const answer = await readMail(email, /You can sell tickets/);
  const link = new URL(/https?:\S+reset-password\S+/.exec(answer.text)![0]);
  await page.goto(link.pathname + link.search);
  await page.getByLabel("New password", { exact: true }).fill(password);
  await page.getByLabel("Same password again", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Save password" }).click();
  await page.waitForURL("**/login?reason=password");
  await fillLogin(page, { email, password });
  await page.waitForURL("**/organizer");
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("Two steps to your first sale")).toBeVisible();
  await page.getByRole("link", { name: "1. Add a location" }).click();
  await expect(page).toHaveURL("/organizer/locations");
});

test("a rejected organizer reads the reason by mail", async ({ openAs }) => {
  const group = newGroup("Bus line");
  await applyAs(group);
  const desk = await openAs(admin, "/admin/organizer-requests");
  const row = desk.getByRole("listitem").filter({ hasText: group.name });
  await row.getByRole("button", { name: "Reject" }).click();
  await desk.getByRole("button", { name: "Reject request" }).click();
  const reason = desk.getByRole("textbox", { name: "Reason" });
  await expect(reason).toHaveAttribute("aria-invalid", "true");
  await reason.fill("Please write the route too");
  await desk.getByRole("button", { name: "Reject request" }).click();
  await expect(row).toContainText("Rejected");
  await expect(row).toContainText("Please write the route too");

  const answer = await readMail(group.email, /was not accepted/);
  expect(answer.text).toContain("Please write the route too");
  expect(answer.text).toContain("/sell");
});

test("an email with an account cannot apply", async ({ page, customer }) => {
  await page.goto("/sell");
  await page.getByRole("textbox", { name: "Organization" }).fill("My group");
  await page.getByRole("textbox", { name: "Email" }).fill(customer.email);
  await page.getByRole("textbox", { name: "Phone" }).fill("01711223344");
  await page
    .getByRole("textbox", { name: "What do you organize?" })
    .fill("Two concerts a year.");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(
    page.getByText("This email already has an account."),
  ).toBeVisible();
});

test("only visitors see the way to apply", async ({
  page,
  openAs,
  customer,
}) => {
  await page.goto("/register");
  await page.getByRole("link", { name: "Apply as an organizer" }).click();
  await expect(page).toHaveURL("/sell");
  await page.goto("/");
  const band = page.getByRole("link", { name: "Apply as an organizer" });
  await expect(band).toHaveAttribute("href", "/sell");

  await logIn(page, customer, "/");
  await expect(page.getByRole("link", { name: /^Profile of/ })).toBeVisible();
  await expect(band).toHaveCount(0);
  await expect(page.getByRole("link", { name: "For organizers" })).toHaveCount(
    0,
  );
  await page.goto("/sell");
  await expect(
    page.getByText("Organizers have their own account"),
  ).toBeVisible();

  const host = await openAs(organizer, "/sell");
  await expect(host).toHaveURL("/organizer");
  const desk = await openAs(admin, "/sell");
  await expect(desk).toHaveURL("/admin/organizer-requests");
});
