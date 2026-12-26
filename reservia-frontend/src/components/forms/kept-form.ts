import { unstable_rethrow } from "next/navigation";
import { messageFor } from "@/lib/api/messages";
import type { FormState } from "@/lib/form-state";
import { withoutSecrets } from "@/lib/without-secrets";

const problem = "SERVICE_UNAVAILABLE";

export function keptForm(error: unknown, form?: FormData): FormState {
  unstable_rethrow(error);
  const typed = [...(form ?? [])].filter(
    (field): field is [string, string] =>
      typeof field[1] === "string" && !field[0].startsWith("$"),
  );
  return {
    values: withoutSecrets(Object.fromEntries(typed)),
    error: { code: problem, ...messageFor(problem) },
  };
}
