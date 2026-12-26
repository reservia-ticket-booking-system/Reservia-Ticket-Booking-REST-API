import { isOnlyThisMail, isWrongAddress } from './mail-error.js';

const refused = (response: string, code = 'EENVELOPE') => ({
  code,
  command: code === 'EENVELOPE' ? 'RCPT TO' : 'DATA',
  responseCode: Number(response.slice(0, 3)),
  response,
});

describe('mail errors', () => {
  it.each([
    [refused('550 5.1.1 No such user'), true, true],
    [refused('550 User unknown'), true, true],
    [refused('552 5.2.2 Mailbox full'), true, false],
    [refused('451 4.3.0 Try again later'), true, false],
    [refused('554 Message refused', 'EMESSAGE'), true, false],
    [refused('550 5.4.5 Daily user sending limit exceeded'), false, false],
    [refused('550 5.7.0 Too many emails per second'), false, false],
    [refused('550 Quota exceeded'), false, false],
    [refused('421 4.7.0 Try later', 'EMESSAGE'), false, false],
    [{ code: 'EAUTH', responseCode: 535 }, false, false],
    [{ code: 'ESOCKET' }, false, false],
    [new Error('unknown'), false, false],
  ])('%o', (error, onlyThisMail, wrongAddress) => {
    expect(isOnlyThisMail(error)).toBe(onlyThisMail);
    expect(isWrongAddress(error)).toBe(wrongAddress);
  });
});
