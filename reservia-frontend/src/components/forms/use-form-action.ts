"use client";

import { useActionState, useEffect, useLayoutEffect, useRef } from "react";
import type { FormState } from "@/lib/form-state";
import { keptForm } from "./kept-form";
import { useIsReady } from "./use-is-ready";

type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

export function useFormAction(action: FormAction) {
  const isReady = useIsReady();
  const keepForm: FormAction = (last, form) =>
    action(last, form).catch((error) => keptForm(error, form));
  const [state, formAction, isPending] = useActionState(
    isReady ? keepForm : action,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);

  useLayoutEffect(() => {
    const form = formRef.current;
    return () => form?.reset();
  }, []);

  useEffect(() => {
    if (!state.fields) return;
    formRef.current
      ?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid]")
      ?.focus();
  }, [state]);

  return { state, formAction, formRef, isPending };
}
