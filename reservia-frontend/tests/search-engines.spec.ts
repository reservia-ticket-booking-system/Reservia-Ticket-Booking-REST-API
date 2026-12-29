import { makeEvent } from "./support/api";
import { expect, test } from "./support/test";

test("every public page has its own description and main address", async ({
  page,
}) => {
  const event = await makeEvent();
  const pages = {
    "/": "/",
    "/events?type=bus&page=1": "/events",
    [`/events/${event.id}?from=chat`]: `/events/${event.id}`,
    [`/events/${event.id}/seats`]: `/events/${event.id}`,
    "/sell": "/sell",
    "/about": "/about",
    "/faq": "/faq",
    "/contact": "/contact",
    "/terms": "/terms",
    "/refund": "/refund",
    "/privacy": "/privacy",
    "/login?next=%2Ftickets": "/login",
    "/register": "/register",
    "/forgot-password": "/forgot-password",
  };
  const texts = new Set<string>();

  for (const [path, main] of Object.entries(pages)) {
    await page.goto(path);
    const address = page.locator('link[rel="canonical"]').first();
    await expect(address, path).toHaveAttribute(
      "href",
      new RegExp(`^https?://[^/]+${main === "/" ? "/?" : main}$`),
    );
    const text = page.locator('meta[name="description"]');
    await expect(text, path).toHaveCount(1);
    texts.add((await text.getAttribute("content")) ?? "");
  }
  expect(texts.size).toBe(Object.keys(pages).length);
});
