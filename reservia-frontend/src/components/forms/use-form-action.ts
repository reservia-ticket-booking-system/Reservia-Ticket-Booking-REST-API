"use client";

import { useActionState, useEffect, useLayoutEffect, useRef } from "react";
import type { FormState } from "@/lib/form-state";

type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

export function useFormAction(action: FormAction) {
  const [state, formAction, isPending] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);

  useLayoutEffect(() => {
    const form = formRef.current;
    return () => form?.reset();
  }, []);

  useEffect(() => {
    if (!state.fields) return;
    formRef.current
      ?.querySelector<HTMLInputElement>("[aria-invalid=true]")
      ?.focus();
  }, [state]);

  return { state, formAction, formRef, isPending };
}
