import { test as base, type Page } from "@playwright/test";
import { makeCustomer, type Customer, type Login } from "./api";
import { logIn } from "./pages";

type Fixtures = {
  customer: Customer;
  openAs: (person: Login, path?: string) => Promise<Page>;
};

export const test = base.extend<Fixtures>({
  customer: async ({}, provide) => {
    await provide(await makeCustomer());
  },
  openAs: async ({ browser, contextOptions }, provide) => {
    const contexts: Awaited<ReturnType<typeof browser.newContext>>[] = [];
    await provide(async (person, path) => {
      const context = await browser.newContext(contextOptions);
      contexts.push(context);
      const page = await context.newPage();
      await logIn(page, person, path);
      return page;
    });
    await Promise.all(contexts.map((context) => context.close()));
  },
});

export { expect } from "@playwright/test";
