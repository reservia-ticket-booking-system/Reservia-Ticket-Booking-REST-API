import type { Page } from "@playwright/test";

export const software3d = {
  args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
};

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
