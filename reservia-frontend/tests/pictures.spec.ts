import { makeEvent } from "./support/api";
import { logIn } from "./support/pages";
import { expectDrawn, lookOf } from "./support/pictures";
import { allowSoftware3d, patience, software3d } from "./support/software-3d";
import { expect, test } from "./support/test";
import { organizer } from "./setup/settings.mjs";

test.use({ ...software3d, viewport: { width: 1024, height: 600 } });
test.describe.configure({ timeout: patience.test });

test("a page for everybody shows its picture in 3D", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await allowSoftware3d(page);
  const { id } = await makeEvent({ type: "bus" });
  for (const path of [
    `/events/${id}`,
    "/about",
    "/faq",
    "/contact",
    "/terms",
    "/refund",
    "/privacy",
    "/login",
    "/not-a-page",
  ]) {
    await page.goto(path);
    await expectDrawn(page.locator("[data-picture-card] canvas").first());
  }
  expect(errors).toEqual([]);
});

test("only the event in front moves in the slideshow", async ({
  page,
  customer,
}) => {
  await allowSoftware3d(page);
  await logIn(page, customer, "/home");
  const slides = page
    .getByRole("group", { name: "Popular now" })
    .locator("[data-slide]");
  const front = slides.first().locator("canvas");
  const beside = slides.nth(1).locator("canvas");
  await expectDrawn(front);
  await expectDrawn(beside);
  await page.waitForTimeout(6000);
  const [first, second] = [await lookOf(front), await lookOf(beside)];
  await expect
    .poll(() => lookOf(front), { timeout: patience.expect })
    .not.toBe(first);
  expect(await lookOf(beside)).toBe(second);
});

test("a device without a graphics card sees icons", async ({ page }) => {
  const { id } = await makeEvent();
  await page.goto(`/events/${id}`);
  const card = page.locator("[data-picture-card]").first();
  await expect(card.locator("svg").first()).toBeVisible();
  const hasSoftware3d = await page.evaluate(
    () => document.createElement("canvas").getContext("webgl2") !== null,
  );
  expect(hasSoftware3d).toBe(true);
  await page.waitForTimeout(4000);
  await expect(card.locator("canvas").first()).toHaveCSS("opacity", "0");
});

test("the pages work without 3D", async ({ page, openAs }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  const event = await makeEvent();
  await page.goto(`/events/${event.id}`);
  await expect(
    page.getByRole("heading", { name: event.name, level: 1 }),
  ).toBeVisible();
  await expect(page.locator("[data-picture-card] svg").first()).toBeVisible();

  const desk = await openAs(organizer, "/organizer");
  await expect(desk.getByText("Orange is sold.")).toBeVisible();
});
