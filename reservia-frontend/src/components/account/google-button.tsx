"use client";

import { useTheme } from "next-themes";
import Script from "next/script";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { FormError } from "@/components/forms/form-error";
import { keptForm } from "@/components/forms/kept-form";
import { loginWithGoogle } from "@/lib/actions/auth";
import type { FormState } from "@/lib/form-state";
import {
  drawGoogleButton,
  googleScript,
  listenToGoogle,
  type GoogleLabel,
} from "@/lib/google-button";
import type { NextPage } from "./next-page";
import { OrDivider } from "./or-divider";

type GoogleButtonProps = {
  clientId: string;
  text: GoogleLabel;
  next: NextPage;
};

export function GoogleButton({ clientId, text, next }: GoogleButtonProps) {
  const [state, logIn, isPending] = useActionState(
    (last: FormState, form: FormData) =>
      loginWithGoogle(last, form).catch((error) => keptForm(error)),
    {},
  );
  const [script, setScript] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const boxRef = useRef<HTMLDivElement>(null);
  const isDark = useTheme().resolvedTheme === "dark";
  const isReady = script === "ready";

  useEffect(() => {
    if (!isReady) return;
    return listenToGoogle(clientId, async (token) => {
      const form = new FormData();
      form.set("idToken", token);
      form.set("next", (await next) ?? "");
      startTransition(() => logIn(form));
    });
  }, [isReady, clientId, next, logIn]);

  useEffect(() => {
    if (!isReady || !boxRef.current) return;
    return drawGoogleButton(boxRef.current, { text, isDark });
  }, [isReady, text, isDark]);

  if (script === "failed") return null;

  return (
    <div className="flex flex-col gap-6">
      <Script
        src={googleScript}
        onReady={() => setScript("ready")}
        onError={() => setScript("failed")}
      />
      <FormError error={state.error} />
      <div
        ref={boxRef}
        inert={isPending}
        className={`flex h-11 justify-center scheme-light transition-opacity duration-150 ${isPending ? "opacity-50" : ""}`}
      />
      <p role="status" className="sr-only">
        {isPending && "Logging in with Google"}
      </p>
      <OrDivider />
    </div>
  );
}
