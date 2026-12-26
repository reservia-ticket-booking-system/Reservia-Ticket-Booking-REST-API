import { hidePrivateData } from './private-data.js';

describe('hidePrivateData', () => {
  it.each([
    ['my mail is ayesha.r@example.com ok?', 'my mail is [hidden] ok?'],
    ['call 01712345678', 'call [hidden]'],
    ['call +880 1712-345678 now', 'call [hidden] now'],
    ['আমার নম্বর ০১৭১২৩৪৫৬৭৮', 'আমার নম্বর [hidden]'],
    ['ticket RSV-7K2M-9QXA', 'ticket [hidden]'],
    ['trx 9J8K7L6M5N sent', 'trx [hidden] sent'],
    ['trx dbk4x1z9qp sent', 'trx [hidden] sent'],
  ])('hides %s', (text, expected) => {
    expect(hidePrivateData(text)).toBe(expected);
  });

  it.each([
    'Is there a bus on 28 December 2026 at 21:30?',
    'I paid 1500 BDT for booking 1234567890',
    'understand departures',
  ])('leaves %s alone', (text) => {
    expect(hidePrivateData(text)).toBe(text);
  });
});
