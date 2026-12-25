export const passwordRules = [
  { label: "8 to 20 characters", test: (value: string) => /^.{8,20}$/.test(value) },
  { label: "A small letter", test: (value: string) => /[a-z]/.test(value) },
  { label: "A capital letter", test: (value: string) => /[A-Z]/.test(value) },
  { label: "A number", test: (value: string) => /\d/.test(value) },
  {
    label: "A special character",
    test: (value: string) => /[^\da-zA-Z]/.test(value),
  },
];

type Check = (value: string) => string | null;

export const checks = {
  name: (value) =>
    value.length >= 3 && value.length <= 100
      ? null
      : "Write a name with 3 to 100 letters.",
  email: (value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 150
      ? null
      : "Write a full email, like nadia@example.com.",
  phone: (value) =>
    /^(\+?88)?01[3-9]\d{8}$/.test(value)
      ? null
      : "Write a mobile number, like 01712345678.",
  optionalPhone: (value) => (value === "" ? null : checks.phone(value)),
  password: (value) => (value ? null : "Write your password."),
  newPassword: (value) => {
    const missing = passwordRules.find((rule) => !rule.test(value));
    return missing ? `Still missing: ${missing.label.toLowerCase()}.` : null;
  },
  code: (value) => (/^\d{6}$/.test(value) ? null : "Type all 6 digits."),
  transactionId: (value) =>
    /^[A-Z0-9]{8,12}$/.test(value) ? null : "8 to 12 letters and numbers.",
} satisfies Record<string, Check> as Record<string, Check>;

export function checkForm(
  form: FormData,
  wanted: Record<string, keyof typeof checks>,
) {
  const values: Record<string, string> = {};
  const fields: Record<string, string> = {};

  for (const [name, check] of Object.entries(wanted)) {
    const raw = String(form.get(name) ?? "");
    values[name] = /password/i.test(name) ? raw : raw.trim();
    const problem = checks[check](values[name]);
    if (problem) fields[name] = problem;
  }
  return { values, fields, isValid: Object.keys(fields).length === 0 };
}
