import { MAX_ROWS, rowName } from './seat-rows.js';

describe('rowName', () => {
  it('goes on with two letters after Z', () => {
    expect([0, 1, 25, 26, 27, 51, 52, 701].map(rowName)).toEqual([
      'A',
      'B',
      'Z',
      'AA',
      'AB',
      'AZ',
      'BA',
      'ZZ',
    ]);
  });

  it('never gives the same name twice or more than two letters', () => {
    const names = Array.from({ length: MAX_ROWS }, (_, i) => rowName(i));
    expect(new Set(names).size).toBe(MAX_ROWS);
    expect(names.every((name) => /^[A-Z]{1,2}$/.test(name))).toBe(true);
  });
});
