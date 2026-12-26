export function exactText(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}
