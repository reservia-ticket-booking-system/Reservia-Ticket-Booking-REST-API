import type { Page } from "@playwright/test";
import { callBackend, getToken, makeEvent } from "./support/api";
import { pickSeats } from "./support/pages";
import { expect, test } from "./support/test";
import { organizer } from "./setup/settings.mjs";

async function holdInFrontOfCamera(gate: Page, ticket: Page) {
  await gate.exposeFunction("photo", async () => {
    const code = ticket.getByRole("img", { name: "Code of your ticket" });
    return (await code.screenshot()).toString("base64");
  });
  await gate.addInitScript(() => {
    Reflect.deleteProperty(window, "BarcodeDetector");
    navigator.mediaDevices.getUserMedia = async () => {
      const { photo } = window as unknown as { photo: () => Promise<string> };
      const picture = new Image();
      picture.src = `data:image/png;base64,${await photo()}`;
      await picture.decode();

      const scene = document.createElement("canvas");
      scene.width = 1280;
      scene.height = 720;
      const paper = scene.getContext("2d")!;
      const draw = () => {
        paper.resetTransform();
        paper.fillStyle = "#6b6f76";
        paper.fillRect(0, 0, 1280, 720);
        paper.translate(660, 350);
        paper.rotate(0.15);
        paper.drawImage(picture, -190, -190, 380, 380);
      };
      draw();
      setInterval(draw, 100);
      return scene.captureStream(10);
    };
  });
}

test("the camera reads a ticket in a browser that cannot do it alone", async ({
  openAs,
  customer,
}) => {
  const event = await makeEvent({ pricePerTicket: 0 });
  const ticket = await openAs(customer, `/events/${event.id}/seats`);
  await pickSeats(ticket, "A1");
  await ticket.getByRole("button", { name: "Continue" }).click();
  await ticket.getByRole("button", { name: "Get the tickets" }).click();
  await ticket.getByRole("link", { name: "Show ticket" }).click();
  await expect(
    ticket.getByRole("img", { name: "Code of your ticket" }),
  ).toBeVisible();

  const gate = await openAs(organizer);
  await holdInFrontOfCamera(gate, ticket);
  await gate.goto(`/organizer/scan?event=${event.id}`);
  await gate.getByRole("button", { name: "Start camera" }).click();
  await expect(gate.getByRole("dialog", { name: "Welcome" })).toContainText(
    customer.name,
  );
  await gate.getByRole("button", { name: "Next person" }).click();
  await expect(
    gate.getByRole("dialog", { name: "Already used" }),
  ).toBeVisible();
});

test("a cancelled event is not offered at the gate", async ({ openAs }) => {
  const soon = Date.now() + 600_000;
  const event = await makeEvent({
    startsAt: new Date(soon).toISOString(),
    endsAt: new Date(soon + 3_600_000).toISOString(),
  });
  await callBackend(`/resources/${event.id}/cancel`, {
    method: "PATCH",
    token: await getToken(organizer),
    body: { reason: "The hall is closed." },
  });
  const gate = await openAs(organizer, "/organizer/scan");
  const events = gate.getByRole("main").getByRole("combobox").first();
  await expect(events).toBeVisible();
  await expect(events.getByRole("option", { name: event.name })).toHaveCount(0);
});

test("the gate says why the camera stays closed without https", async ({
  openAs,
}) => {
  const gate = await openAs(organizer);
  await gate.addInitScript(() => {
    Object.defineProperty(window, "isSecureContext", { value: false });
  });
  await gate.goto("/organizer/scan");
  await gate.getByRole("button", { name: "Start camera" }).click();
  await expect(gate.getByText("when the address starts with https")).toBeVisible();
  await expect(gate.getByRole("button", { name: "Try again" })).toHaveCount(0);
});

test("the gate says so when there is no camera", async ({ openAs }) => {
  const gate = await openAs(organizer);
  await gate.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("None", "NotFoundError");
    };
  });
  await gate.goto("/organizer/scan");
  await gate.getByRole("button", { name: "Start camera" }).click();
  await expect(gate.getByText("No camera found.")).toBeVisible();
  await expect(gate.getByRole("button", { name: "Try again" })).toBeVisible();
});
