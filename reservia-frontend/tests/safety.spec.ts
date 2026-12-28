import { getToken, makeEvent } from "./support/api";
import { logIn } from "./support/pages";
import { expect, test } from "./support/test";
import { admin, organizer, site } from "./setup/settings.mjs";

const pages = {
  customer: ["/home", "/bookings", "/tickets", "/events/1/seats"],
  organizer: [
    "/organizer",
    "/organizer/events",
    "/organizer/events/new",
    "/organizer/locations",
    "/organizer/bookings",
    "/organizer/scan",
  ],
  admin: [
    "/admin",
    "/admin/users",
    "/admin/organizer-requests",
    "/admin/events",
    "/admin/events/1/seats",
    "/admin/locations",
    "/admin/bookings",
    "/admin/payments",
    "/admin/audit",
    "/admin/ip-blocks",
  ],
};

const openToGuests = "/events/1/seats";
const everyPage = [...Object.values(pages).flat(), "/profile"].filter(
  (path) => path !== openToGuests,
);
const privateData = /@reservia\.test|017\d{8}|RSV-[0-9A-F]{4}-[0-9A-F]{4}/;

function fakeToken(role: string) {
  const encode = (part: object) =>
    Buffer.from(JSON.stringify(part)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 900;
  return [
    encode({ alg: "HS256", typ: "JWT" }),
    encode({ id: 1, email: "nobody@reservia.test", role, exp }),
    "a".repeat(43),
  ].join(".");
}

test("a visitor has to log in for every closed page", async ({ request }) => {
  for (const path of everyPage) {
    const answer = await request.get(path, { maxRedirects: 0 });
    expect(answer.status(), path).toBe(307);
    expect(answer.headers().location, path).toContain("/login?next=");
  }
  const map = await request.get(openToGuests, { maxRedirects: 0 });
  expect(map.status()).toBe(200);
  expect(await map.text()).not.toMatch(privateData);
});

test("nobody can open the pages of another role", async ({ openAs, customer }) => {
  const people = [
    { page: await openAs(customer), closed: [...pages.organizer, ...pages.admin] },
    { page: await openAs(organizer), closed: [...pages.customer, ...pages.admin] },
    { page: await openAs(admin), closed: [...pages.customer, ...pages.organizer] },
  ];
  for (const { page, closed } of people) {
    for (const path of closed) {
      const answer = await page.request.get(path, { maxRedirects: 0 });
      expect(answer.status(), path).toBe(307);
      expect(answer.headers().location, path).toMatch(
        /\/(no-access|home|organizer|admin)$/,
      );
    }
  }
});

test("a made-up login shows nothing", async ({ browser }) => {
  for (const [role, paths] of Object.entries(pages)) {
    const context = await browser.newContext({ baseURL: site });
    await context.addCookies([
      { name: "reservia_access", value: fakeToken(role), url: site },
    ]);
    for (const path of paths) {
      const answer = await context.request.get(path);
      expect(await answer.text(), path).not.toMatch(privateData);
    }
    const page = await context.newPage();
    await page.goto(paths[0]);
    await expect(page).toHaveURL(/\/login\?reason=ended/);
    await context.close();
  }
});

test("a booking of somebody else stays closed", async ({ openAs, customer }) => {
  const page = await openAs(customer);
  for (const path of ["/bookings/1", "/bookings/1/pay", "/bookings/1/result"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  }
});

test("the browser never sees a token", async ({ page, customer }) => {
  await logIn(page, customer);
  const cookies = await page.context().cookies();
  const login = cookies.filter((cookie) => cookie.name.startsWith("reservia_"));
  expect(login.map((cookie) => cookie.name).sort()).toEqual([
    "reservia_access",
    "reservia_renew",
  ]);
  for (const cookie of login) {
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
  }

  const seen = await page.evaluate(() =>
    [
      document.cookie,
      JSON.stringify(localStorage),
      JSON.stringify(sessionStorage),
      document.documentElement.outerHTML,
    ].join("\n"),
  );
  expect(seen).not.toMatch(/eyJ[\w-]+\.eyJ/);
  for (const { value } of login) expect(seen).not.toContain(value);
});

test("a form sent from another website changes nothing", async ({
  page,
  customer,
}) => {
  await logIn(page, customer, "/profile");
  const sending = page.waitForRequest((request) => request.method() === "POST");
  await page.route("**/profile", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await page.getByRole("textbox", { name: "Full name" }).fill("Changed by a stranger");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const form = await sending;

  const answer = await page.request.post("/profile", {
    headers: { ...form.headers(), origin: "https://evil.example" },
    data: form.postDataBuffer()!,
  });
  expect(answer.ok()).toBe(false);

  await page.unroute("**/profile");
  await page.goto("/profile");
  await expect(page.getByRole("textbox", { name: "Full name" })).toHaveValue(customer.name);
});

test("another website cannot use up the questions of a visitor", async ({
  request,
}) => {
  const answer = await request.post("/api/chat", {
    headers: { "Content-Type": "text/plain" },
    data: JSON.stringify({ messages: [{ author: "user", text: "Hi" }] }),
  });
  expect(answer.status()).toBe(415);
});

test("every page carries the safety headers", async ({ request }) => {
  for (const path of ["/", "/login", "/events/1", "/admin", "/no-such-page"]) {
    const headers = (await request.get(path, { maxRedirects: 0 })).headers();
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"], path).toContain("default-src 'self'");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["strict-transport-security"], path).toBeDefined();
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
});

test("the safety rules do not break a page", async ({ page, openAs }) => {
  const event = await makeEvent();
  const desk = await openAs(admin);
  const problems: string[] = [];
  for (const one of [page, desk]) {
    one.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    one.on("pageerror", (error) => problems.push(String(error)));
  }

  const open = [
    "/",
    "/events",
    `/events/${event.id}`,
    "/login",
    "/faq",
    "/privacy",
  ];
  for (const path of open) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  for (const path of pages.admin) {
    await desk.goto(path);
    await expect(desk.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect(problems).toEqual([]);
});

test("the backend refuses what the website hides", async ({ customer }) => {
  await expect(getToken({ ...customer, password: "Wrong@1234" })).rejects.toThrow(
    "WRONG_LOGIN",
  );
});
