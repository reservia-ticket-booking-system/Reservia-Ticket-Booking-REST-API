export type BkashSms = {
  text: string;
  money: { transactionId: string; amount: number; senderNumber: string } | null;
};

const START = /^.{0,20}?(?:You have received|Cash In)\b/i;
const HEAD =
  /(?:You have received(?: payment)?|Cash In)\s+Tk\.?\s*([\d,]+(?:\.\d{1,2})?)\s+from\s+(?:\+?88)?(01\d{9})(?!\d)/i;
const TAIL =
  /Balance\s+Tk\.?\s*[\d,]+(?:\.\d{1,2})?\.?\s+TrxID:?\s+([A-Z0-9]{8,12})\s+at\s+\d{1,2}\/\d{1,2}\/\d{4}/gi;

export function readBkashSms(text: string): BkashSms[] {
  const messages: string[] = [];
  let isOpen = false;
  for (const line of text.split(/\r?\n/).map((part) => part.trim())) {
    if (START.test(line)) {
      messages.push(line);
      isOpen = true;
    } else if (isOpen && line) {
      messages[messages.length - 1] += ` ${line}`;
    } else if (/TrxID/i.test(line)) {
      messages.push(line);
    }
    if (isOpen && lastTransactionId(messages[messages.length - 1])) {
      isOpen = false;
    }
  }
  return messages.map((message) => ({
    text: message.slice(0, 60),
    money: START.test(message) ? readMoney(message) : null,
  }));
}

export function lastElevenDigits(phoneNumber: string | null): string {
  return (phoneNumber ?? '').replace(/\D/g, '').slice(-11);
}

function readMoney(message: string): BkashSms['money'] {
  const head = HEAD.exec(message);
  const transactionId = lastTransactionId(message);
  if (!head || !transactionId) {
    return null;
  }
  return {
    transactionId: transactionId,
    amount: Number(head[1].replace(/,/g, '')),
    senderNumber: head[2],
  };
}

function lastTransactionId(message: string): string | null {
  return [...message.matchAll(TAIL)].at(-1)?.[1].toUpperCase() ?? null;
}
