import type { Page } from "@playwright/test";
import { googleScript } from "@/lib/google-button";
import { google } from "../setup/settings.mjs";

type Person = { sub: string; email: string; name: string; aud?: string };

function fakeGoogle(token: string) {
  let answer: (login: { credential: string }) => void;
  const id = {
    initialize(options: { callback: typeof answer }) {
      answer = options.callback;
    },
    renderButton(box: HTMLElement) {
      const button = document.createElement("button");
      button.textContent = "Sign in with Google";
      button.onclick = () => answer({ credential: token });
      box.replaceChildren(button);
    },
  };
  Object.assign(window, { google: { accounts: { id } } });
}

export async function answerAsGoogle(page: Page, person: Person) {
  const answer = await fetch(`${google}/?${new URLSearchParams(person)}`);
  const token = await answer.text();
  await page.route(googleScript, (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `(${fakeGoogle})(${JSON.stringify(token)})`,
    }),
  );
}
