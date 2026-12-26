type SmtpError = {
  code?: string;
  command?: string;
  responseCode?: number;
  response?: string;
};

const PROVIDER_LIMIT = /\b[45]\.(4\.5|7\.\d+)\b|limit|quota|too many/i;
const UNKNOWN_ADDRESS = /\b5\.1\.\d+\b/;
const DETAILED_CODE = /\b[45]\.\d+\.\d+\b/;

export function isOnlyThisMail(error: unknown): boolean {
  const { code, command, responseCode, response } = error as SmtpError;
  const isRefused =
    (code === 'EENVELOPE' && command === 'RCPT TO') || code === 'EMESSAGE';
  return (
    isRefused && responseCode !== 421 && !PROVIDER_LIMIT.test(response ?? '')
  );
}

export function isWrongAddress(error: unknown): boolean {
  const { code, responseCode = 0, response = '' } = error as SmtpError;
  return (
    code === 'EENVELOPE' &&
    responseCode >= 500 &&
    isOnlyThisMail(error) &&
    (UNKNOWN_ADDRESS.test(response) || !DETAILED_CODE.test(response))
  );
}
