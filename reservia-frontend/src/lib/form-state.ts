import { ApiError } from "./api/client";
import { messageFor } from "./api/messages";

export type Problem = {
  code: string;
  title: string;
  text: string;
  seconds?: number | null;
};

export type FormState = {
  error?: Problem;
  fields?: Record<string, string>;
  values?: Record<string, string>;
  saved?: string;
};

export function withoutSecrets(values: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(values).filter(([name]) => !/password|code/i.test(name)),
  );
}

export function failedForm(
  error: unknown,
  values: Record<string, string> = {},
): FormState {
  if (!(error instanceof ApiError)) throw error;

  const safeValues = withoutSecrets(values);
  if (error.code === "INVALID_VALUES" && error.fields.length > 0) {
    return {
      values: safeValues,
      fields: Object.fromEntries(
        error.fields.map(({ field, messages }) => [field, messages[0]]),
      ),
    };
  }
  return {
    values: safeValues,
    error: {
      code: error.code,
      ...messageFor(error.code),
      seconds: error.retryAfter,
    },
  };
}

export function problemOf(error: unknown): Problem {
  const { error: found } = failedForm(error);
  return found ?? { code: "INVALID_VALUES", ...messageFor("INVALID_VALUES") };
}
