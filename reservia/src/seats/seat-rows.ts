export const MAX_SEATS = 5000;
export const MAX_SEATS_PER_ROW = 50;
export const MAX_ROWS = 26 + 26 * 26;

export function rowName(index: number): string {
  const last = String.fromCharCode(65 + (index % 26));
  return index < 26 ? last : rowName(Math.floor(index / 26) - 1) + last;
}

export const inSeatOrder = (seat: string) =>
  `length(${seat}.row_letter), ${seat}.row_letter, ${seat}.column_number`;
