import type { Page } from "@playwright/test";
import { logIn } from "./support/pages";
import { allowSoftware3d, patience, software3d } from "./support/software-3d";
import { expect as baseExpect, test } from "./support/test";
import { admin, organizer } from "./setup/settings.mjs";

test.use({ ...software3d, viewport: { width: 1024, height: 600 } });
test.describe.configure({ timeout: patience.test });

const expect = baseExpect.configure({ timeout: patience.expect });

const pictures = (page: Page) => page.locator("main canvas");

const look = (page: Page, index: number) =>
  pictures(page)
    .nth(index)
    .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

async function expectDrawn(page: Page, index: number) {
  await pictures(page).nth(index).scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      pictures(page)
        .nth(index)
        .evaluate((canvas: HTMLCanvasElement) => {
          const pen = canvas.getContext("2d");
          if (!pen || !canvas.width || !canvas.height) return false;
          const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
          return data.some((value, place) => place % 4 === 3 && value > 200);
        }),
    )
    .toBe(true);
}

test("customer, organizer and admin see their own pass", async ({
  openAs,
  customer,
}) => {
  const people = [
    { person: customer, role: "Customer" },
    { person: organizer, role: "Organizer" },
    { person: admin, role: "Admin" },
  ];
  for (const { person, role } of people) {
    const page = await openAs(person);
    await allowSoftware3d(page);
    await page.goto("/profile");
    await expect(
      page.getByRole("heading", { name: "Profile", level: 1 }),
    ).toBeVisible();
    await expect(
      page.locator("main header").getByText(role, { exact: true }).last(),
    ).toBeVisible();
    await expectDrawn(page, 0);
  }
});

test("a new name is on the page at once", async ({ page, customer }) => {
  await allowSoftware3d(page);
  await logIn(page, customer, "/profile");
  await expectDrawn(page, 0);
  await page.getByRole("textbox", { name: "Full name" }).fill("Nadia Rahman");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect(page.locator("main header")).toContainText("Nadia Rahman");
  await expectDrawn(page, 0);
});

test("the pictures stand still for people who want less motion", async ({
  page,
  customer,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await allowSoftware3d(page);
  await logIn(page, customer, "/profile");
  for (const index of [0, 1, 2, 3]) await expectDrawn(page, index);

  await pictures(page).nth(2).scrollIntoViewIfNeeded();
  const before = await look(page, 2);
  await page.getByLabel("Password now").focus();
  await page.mouse.move(400, 300);
  await page.waitForTimeout(700);
  expect(await look(page, 2)).toBe(before);
});

test("the lock opens while a password is typed", async ({ page, customer }) => {
  await allowSoftware3d(page);
  await logIn(page, customer, "/profile");
  await page.mouse.move(0, 0);
  await expectDrawn(page, 2);
  const settled = async () => {
    const first = await look(page, 2);
    await page.waitForTimeout(400);
    return (await look(page, 2)) === first;
  };
  await expect.poll(settled, { timeout: 15_000 }).toBe(true);
  const closed = await look(page, 2);
  await page.getByLabel("Password now").focus();
  await expect.poll(() => look(page, 2)).not.toBe(closed);
});

test("the profile works without 3D", async ({ page, customer }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await logIn(page, customer, "/profile");
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveValue(
    customer.email,
  );
  await page.getByRole("textbox", { name: "Phone" }).fill("01712345678");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect(pictures(page).first()).toHaveCSS("opacity", "0");
});
