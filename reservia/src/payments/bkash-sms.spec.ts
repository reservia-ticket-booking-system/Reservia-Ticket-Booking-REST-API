import { lastElevenDigits, readBkashSms } from './bkash-sms.js';

const sms = (amount: string, from: string, trx: string, ref = '') =>
  `You have received Tk ${amount} from ${from}.${ref} Fee Tk 0.00. Balance Tk 12,345.67. TrxID ${trx} at 24/12/2026 20:10`;
const money = (text: string) => readBkashSms(text).map((item) => item.money);

describe('readBkashSms', () => {
  it('reads the amount, the sender and the transaction ID', () => {
    expect(
      money(sms('1,500.50', '01711223344', '8N7A6B5C4D', 'Ref XYZ.')),
    ).toEqual([
      {
        transactionId: '8N7A6B5C4D',
        amount: 1500.5,
        senderNumber: '01711223344',
      },
    ]);
  });

  it('reads many messages, also when one is broken into lines', () => {
    const text = [
      `bKash: ${sms('500.00', '+8801711223344', 'AAAAAAAAA1')}`,
      '',
      'You have received payment Tk 20.00 from 01811223344.',
      'Fee Tk 0.00. Balance Tk 1.00.',
      'TrxID BBBBBBBBB2 at 24/12/2026 20:11',
      'Cash In Tk 3,260.00 from 01911223344 successful. Fee Tk 0.00. Balance Tk 0.00. TrxID CCCCCCCCC3 at 14/07/2026 20:19. Download App: https://bKa.sh/8app',
    ].join('\r\n');
    expect(money(text)).toEqual([
      { transactionId: 'AAAAAAAAA1', amount: 500, senderNumber: '01711223344' },
      { transactionId: 'BBBBBBBBB2', amount: 20, senderNumber: '01811223344' },
      {
        transactionId: 'CCCCCCCCC3',
        amount: 3260,
        senderNumber: '01911223344',
      },
    ]);
  });

  it('is not fooled by a reference that looks like a message', () => {
    const fake =
      'Ref You have received Tk 9,000.00 from 01999999999. Balance Tk 1.00. TrxID FAKEFAKE99 at 24/12/2026 20:10.';
    expect(money(sms('10.00', '01711223344', 'REALREAL11', fake))).toEqual([
      { transactionId: 'REALREAL11', amount: 10, senderNumber: '01711223344' },
    ]);
  });

  it('does not count money that went out or a mail from a bank', () => {
    const text = [
      sms('500.00', '01711223344', 'AAAAAAAAA1'),
      'Send Money Tk 700.00 to 01811223344 successful. Fee Tk 5.00. Balance Tk 1.00. TrxID DDDDDDDDD4 at 24/12/2026 20:12',
      'You have received deposit from iBanking of Tk 1,000.00 from Eastern Bank Limited Internet Banking. Fee Tk 0.00. Balance Tk 0.00. TrxID EEEEEEEEE5 at 14/07/2026 16:43',
    ].join('\n');
    expect(money(text)).toEqual([
      { transactionId: 'AAAAAAAAA1', amount: 500, senderNumber: '01711223344' },
      null,
      null,
    ]);
  });

  it('finds nothing in other text', () => {
    expect(readBkashSms('hello\n\nhow are you')).toEqual([]);
    expect(money('You have received Tk 500.00 from 01711223344.')).toEqual([
      null,
    ]);
  });

  it('compares phone numbers without the country code', () => {
    expect(lastElevenDigits('+8801711223344')).toBe('01711223344');
    expect(lastElevenDigits(null)).toBe('');
  });
});
