import type { Page } from "@playwright/test";
import { logIn } from "./support/pages";
import { expect, test } from "./support/test";

const showOf = (page: Page, name: string) => page.getByRole("group", { name });

const frontOf = (page: Page, name: string) =>
  showOf(page, name).locator("[data-slide]:not([inert])");

const numberOf = async (page: Page, name: string) => {
  const label = await frontOf(page, name).getAttribute("aria-label");
  return Number(label?.split(" ")[0]);
};

test("the arrows turn the events and the front one opens", async ({
  page,
  customer,
}) => {
  await logIn(page, customer, "/home");
  const show = showOf(page, "Coming soon");
  await page.getByRole("button", { name: "Pause: Coming soon" }).click();
  const count = await show.locator("[data-slide]").count();
  expect(count).toBeGreaterThan(2);

  await page.getByRole("button", { name: "Next: Coming soon" }).click();
  await expect(show.getByRole("status")).toContainText(`2 of ${count}: `);
  await expect.poll(() => numberOf(page, "Coming soon")).toBe(2);
  await expect(frontOf(page, "Coming soon")).toHaveCount(1);

  const back = page.getByRole("button", { name: "Previous: Coming soon" });
  await back.click();
  await expect(show.getByRole("status")).toContainText(`1 of ${count}: `);
  await back.click();
  await expect(show.getByRole("status")).toContainText(
    `${count} of ${count}: `,
  );
  await expect.poll(() => numberOf(page, "Coming soon")).toBe(count);

  await page.waitForTimeout(1000);
  const front = frontOf(page, "Coming soon").getByRole("link");
  const name = await front.innerText();
  await front.click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  await page.goBack();
  await expect.poll(() => numberOf(page, "Coming soon")).toBe(count);
  await expect(
    page.getByRole("button", { name: "Play: Coming soon" }),
  ).toBeVisible();
});

test("two quick clicks on an arrow move two events", async ({
  page,
  customer,
}) => {
  await logIn(page, customer, "/home");
  await page.getByRole("button", { name: "Pause: Coming soon" }).click();
  await page.getByRole("button", { name: "Next: Coming soon" }).dblclick();
  await expect(showOf(page, "Coming soon").getByRole("status")).toContainText(
    "3 of ",
  );
  await expect.poll(() => numberOf(page, "Coming soon")).toBe(3);
});

test("the coming events move by themselves until somebody stops them", async ({
  page,
  customer,
}) => {
  await logIn(page, customer, "/home");
  await showOf(page, "Coming soon").scrollIntoViewIfNeeded();
  await page.mouse.move(2, 2);
  await expect.poll(() => numberOf(page, "Coming soon")).toBe(2);
  await page.getByRole("button", { name: "Pause: Coming soon" }).click();
  await page.mouse.move(2, 2);
  await page.waitForTimeout(1000);
  const stopped = await numberOf(page, "Coming soon");
  await page.waitForTimeout(6000);
  expect(await numberOf(page, "Coming soon")).toBe(stopped);
  expect(await numberOf(page, "Popular now")).toBe(1);
});

test("the events follow the mouse and do not open by accident", async ({
  page,
  customer,
}) => {
  await logIn(page, customer, "/home");
  const front = frontOf(page, "Popular now");
  await front.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const box = (await front.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height * 0.75];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - box.width * 0.7, y, { steps: 12 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect.poll(() => numberOf(page, "Popular now")).toBe(2);
  await page.waitForTimeout(1000);
  expect(await numberOf(page, "Popular now")).toBe(2);
  expect(new URL(page.url()).pathname).toBe("/home");

  await page.mouse.click(box.x + box.width + 60, y);
  await expect.poll(() => numberOf(page, "Popular now")).toBe(3);
  expect(new URL(page.url()).pathname).toBe("/home");
});

test("nothing moves by itself for people who want less motion", async ({
  page,
  customer,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await logIn(page, customer, "/home");
  await showOf(page, "Coming soon").scrollIntoViewIfNeeded();
  await page.waitForTimeout(6000);
  expect(await numberOf(page, "Coming soon")).toBe(1);
  await expect(
    page.getByRole("button", { name: "Pause: Coming soon" }),
  ).toBeHidden();
  await page.getByRole("button", { name: "Next: Coming soon" }).click();
  await expect.poll(() => numberOf(page, "Coming soon")).toBe(2);
});
