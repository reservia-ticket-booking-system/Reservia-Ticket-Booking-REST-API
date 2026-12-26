export type GoogleLabel = "signin_with" | "signup_with";

type ButtonLook = { text: GoogleLabel; isDark: boolean };

type GoogleId = {
  initialize(options: {
    client_id: string;
    callback: (answer: { credential: string }) => void;
  }): void;
  renderButton(
    box: HTMLElement,
    options: {
      theme: "outline" | "outline_dark";
      text: GoogleLabel;
      logo_alignment: "center";
      width: number;
      locale: string;
    },
  ): void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

export const googleScript = "https://accounts.google.com/gsi/client?hl=en";

const widestButton = 400;

let isStarted = false;
let onLogin: ((token: string) => void) | undefined;

export function listenToGoogle(
  clientId: string,
  listener: (token: string) => void,
) {
  onLogin = listener;
  if (!isStarted) {
    window.google?.accounts.id.initialize({
      client_id: clientId,
      callback: ({ credential }) => onLogin?.(credential),
    });
    isStarted = true;
  }
  return () => {
    if (onLogin === listener) onLogin = undefined;
  };
}

export function drawGoogleButton(
  box: HTMLElement,
  { text, isDark }: ButtonLook,
) {
  let drawnWidth = 0;
  const sizes = new ResizeObserver(([{ contentRect }]) => {
    const width = Math.min(Math.floor(contentRect.width), widestButton);
    if (width === 0 || width === drawnWidth) return;
    drawnWidth = width;
    window.google?.accounts.id.renderButton(box, {
      theme: isDark ? "outline_dark" : "outline",
      text,
      logo_alignment: "center",
      width,
      locale: "en",
    });
  });
  sizes.observe(box);
  return () => sizes.disconnect();
}
