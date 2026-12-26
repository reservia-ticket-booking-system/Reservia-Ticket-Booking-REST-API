import type { Page } from "@playwright/test";

export const software3d = {
  launchOptions: {
    args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
  },
};

export const patience = { test: 150_000, expect: 40_000 };

export async function allowSoftware3d(page: Page) {
  await page.addInitScript(() => {
    const open = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      options?: object,
    ) {
      return open.call(this, kind, {
        ...options,
        failIfMajorPerformanceCaveat: false,
      });
    } as typeof open;
  });
}
