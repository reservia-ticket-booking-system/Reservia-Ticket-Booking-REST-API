import {
  expect as baseExpect,
  test,
  type Locator,
  type Page,
} from "@playwright/test";
import { allowSoftware3d, patience, software3d } from "./support/software-3d";

test.use(software3d);
test.describe.configure({ timeout: patience.test });

const expect = baseExpect.configure({ timeout: patience.expect });

const hallOf = (page: Page) =>
  page.getByRole("region", { name: "From the door to your seat" });

const titles = [
  "Walk in.",
  "Green is free.",
  "This one is yours.",
  "Lights on.",
];

async function goTo(page: Page, part: number) {
  await hallOf(page).evaluate((hall, share) => {
    const { top, height } = hall.getBoundingClientRect();
    const way = height - window.innerHeight;
    window.scrollBy({ top: top + way * share, behavior: "instant" });
  }, part);
}

async function seesOnly(page: Page, title: string) {
  for (const name of titles) {
    await expect(
      hallOf(page).getByRole("listitem").filter({ hasText: name }),
    ).toHaveCSS("opacity", name === title ? "1" : "0");
  }
}

const topOf = (place: Locator) =>
  place.evaluate((element) => Math.round(element.getBoundingClientRect().top));

test("scrolling walks through the hall and ends in the seat", async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await allowSoftware3d(page);

  await page.goto("/");
  const hall = hallOf(page);
  await expect(hall.locator("canvas")).toHaveCount(1);
  await goTo(page, 0);
  await expect(hall.locator("canvas")).toHaveCSS("opacity", "1");

  await goTo(page, 0);
  await seesOnly(page, "Walk in.");
  const door = await page.screenshot();
  await goTo(page, 0.5);
  await seesOnly(page, "This one is yours.");
  await goTo(page, 1);
  await seesOnly(page, "Lights on.");
  expect((await page.screenshot()).equals(door)).toBe(false);
  await goTo(page, 0);
  await seesOnly(page, "Walk in.");

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Explore" })
    .click();
  await expect(page).toHaveURL(/\/events/);
  await page.goBack();
  await expect(hall).toBeInViewport();
  await goTo(page, 1);
  await seesOnly(page, "Lights on.");
  expect(errors).toEqual([]);
});

test("the page stays still when the 3D hall arrives late", async ({ page }) => {
  await allowSoftware3d(page);
  const { promise: isPast, resolve: letIn } = Promise.withResolvers<void>();
  const hallCode = Promise.withResolvers<string>();
  await page.route("**/_next/static/chunks/*.js*", async (route) => {
    const response = await route.fetch();
    if ((await response.text()).includes("WebGLRenderer")) {
      hallCode.resolve(route.request().url());
      await isPast;
    }
    await route.fulfill({ response });
  });

  await page.goto("/", { waitUntil: "commit" });
  const address = await hallCode.promise;
  const next = page.getByRole("region", { name: "Event types" });
  await next.evaluate((section) =>
    section.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  const place = await topOf(next);

  const arrived = page.waitForResponse(address);
  letIn();
  await (await arrived).finished();
  await page.waitForTimeout(500);
  await expect(hallOf(page).locator("canvas")).toHaveCount(0);
  expect(await topOf(next)).toBe(place);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(hallOf(page).locator("canvas")).toHaveCount(1);
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

async function seesPicture(page: Page) {
  await page.goto("/");
  await goTo(page, 0);
  const hall = hallOf(page);
  for (const title of titles) {
    await expect(hall.getByRole("heading", { name: title })).toBeInViewport();
  }
  await expect
    .poll(() =>
      hall
        .locator("img")
        .evaluate((picture: HTMLImageElement) => picture.naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(hall.locator("canvas")).toHaveCount(0);
}

test("the hall is a picture for people who want less motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seesPicture(page);
});

test("the hall is a picture where the browser has no 3D", async ({ page }) => {
  await page.addInitScript(() => {
    const open = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      options?: object,
    ) {
      return kind.startsWith("webgl") ? null : open.call(this, kind, options);
    } as typeof open;
  });
  await seesPicture(page);
});

const seaOf = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", { name: /^Your seat is\s+still free\.$/ }),
  });

test("the last seats rise in 3D and the button still works", async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await allowSoftware3d(page);
  await page.goto("/");
  const sea = seaOf(page);
  const link = sea.getByRole("link", { name: "Find an event" });
  await sea.scrollIntoViewIfNeeded();
  await expect(sea.locator("canvas")).toHaveCSS("opacity", "1");
  await link.scrollIntoViewIfNeeded();
  await page.mouse.move(700, 400);
  await page.mouse.click(700, 400);
  await expect(page).toHaveURL("/");
  await link.click();
  await expect(page).toHaveURL(/\/events$/);
  await page.goBack();
  await expect(sea.locator("canvas")).toHaveCSS("opacity", "1");
  expect(errors).toEqual([]);
});

test("the last seats stand still for people who want less motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await allowSoftware3d(page);
  await page.goto("/");
  const sea = seaOf(page);
  await sea.scrollIntoViewIfNeeded();
  await expect(sea.getByRole("heading")).toBeInViewport();
  await page.waitForTimeout(1000);
  await expect(sea.locator("canvas")).toHaveCount(0);
});

test("the ticket stands beside the title on every screen", async ({ page }) => {
  const title = page.getByRole("heading", { level: 1 });
  const ticket = page.getByText("Night Frequencies Live").first();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const width of [360, 768, 1273, 1280]) {
    await page.setViewportSize({ width, height: 720 });
    await expect(ticket).toBeInViewport();
    const end = await title
      .locator("span")
      .first()
      .evaluate((line) => {
        const words = document.createRange();
        words.selectNodeContents(line);
        return words.getBoundingClientRect().right;
      });
    const box = await ticket.boundingBox();
    expect(box?.x, `${width} px`).toBeGreaterThan(end);
  }
});
