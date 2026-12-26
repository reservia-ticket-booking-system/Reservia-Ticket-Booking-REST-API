export function withoutSecrets(values: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(values).filter(([name]) => !/password|code/i.test(name)),
  );
}
