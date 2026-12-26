import { expect, type Locator } from "@playwright/test";
import { patience } from "./software-3d";

export const lookOf = (picture: Locator) =>
  picture.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

export async function expectDrawn(picture: Locator) {
  await picture.scrollIntoViewIfNeeded();
  await expect
    .poll(
      () =>
        picture.evaluate((canvas: HTMLCanvasElement) => {
          const pen = canvas.getContext("2d");
          if (!pen || !canvas.width || !canvas.height) return false;
          const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
          return data.some((value, place) => place % 4 === 3 && value > 200);
        }),
      { timeout: patience.expect },
    )
    .toBe(true);
}
