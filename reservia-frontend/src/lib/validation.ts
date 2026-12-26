import { rules } from "./rules";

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

function length(least: number, most: number, what: string): Check {
  return (value) =>
    value.length >= least && value.length <= most
      ? null
      : `Write ${what} with ${least} to ${most} letters.`;
}

function wholeNumber(most: number): Check {
  return (value) =>
    /^\d{1,6}$/.test(value) && Number(value) >= 1 && Number(value) <= most
      ? null
      : `Write a number from 1 to ${most}.`;
}

export const checks = {
  name: length(3, 100, "a name"),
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
  aboutEvents: length(10, rules.requestLetters, "something about your events"),
  title: length(3, 150, "a name"),
  city: length(2, 100, "a city"),
  address: (value) => (value ? null : "Address is missing."),
  description: (value) =>
    value.length <= rules.descriptionLetters
      ? null
      : `Use ${rules.descriptionLetters} letters or fewer.`,
  role: (value) =>
    /^(customer|organizer|admin)$/.test(value) ? null : "Pick a role.",
  eventType: (value) =>
    /^(concert|movie|bus|seminar|other)$/.test(value)
      ? null
      : "Pick what it is.",
  location: (value) =>
    /^[1-9]\d{0,8}$/.test(value) ? null : "Pick a location.",
  moment: (value) =>
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
      ? null
      : "Pick a date and a time.",
  seats: wholeNumber(rules.mostSeats),
  seatsInRow: wholeNumber(rules.mostSeatsInRow),
  price: (value) =>
    /^\d{1,7}(\.\d{1,2})?$/.test(value)
      ? null
      : "Write a price in taka. 0 is free.",
  row: (value) =>
    /^[A-Z]{1,2}$/.test(value) ? null : "One or two letters, like A or AB.",
  blockMinutes: (value) =>
    value === "" ? null : wholeNumber(rules.mostBlockMinutes)(value),
  neededReason: length(3, rules.reasonLetters, "a reason"),
  eventReason: length(5, rules.reasonLetters, "a reason"),
  reason: (value) =>
    value.length <= rules.reasonLetters
      ? null
      : `Use ${rules.reasonLetters} letters or fewer.`,
} satisfies Record<string, Check> as Record<string, Check>;

export function checkForm(
  form: FormData,
  wanted: Record<string, keyof typeof checks>,
) {
  const values: Record<string, string> = {};
  const fields: Record<string, string> = {};

  for (const [name, check] of Object.entries(wanted)) {
    const raw = String(form.get(name) ?? "").replace(/\r\n/g, "\n");
    values[name] = /password/i.test(name) ? raw : raw.trim();
    const problem = checks[check](values[name]);
    if (problem) fields[name] = problem;
  }
  return { values, fields, isValid: Object.keys(fields).length === 0 };
}
