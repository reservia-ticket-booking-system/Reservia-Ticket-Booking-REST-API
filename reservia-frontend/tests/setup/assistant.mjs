import { createServer } from "node:http";
import { assistant } from "./settings.mjs";

const failed = new Set();

function answerTo(messages) {
  const [rules] = messages;
  const { content: question } = messages.at(-1);

  if (/my ticket/i.test(question)) {
    const booking = /"booking":(\d+)/.exec(rules.content)?.[1];
    return booking
      ? `Booking ${booking} is ready. Open "My tickets".`
      : "I cannot see any booking here.";
  }
  if (/before/i.test(question)) {
    return `Before that you asked: ${messages.at(-3)?.content ?? "nothing"}`;
  }
  return `You asked: ${question}`;
}

async function readBody(request) {
  let text = "";
  for await (const part of request) text += part;
  return JSON.parse(text);
}

export function openAssistant() {
  createServer(async (request, response) => {
    const { messages } = await readBody(request);
    const question = messages.at(-1).content;

    if (/busy/i.test(question) && !failed.has(question)) {
      failed.add(question);
      response.writeHead(429).end();
      return;
    }
    response.setHeader("Content-Type", "application/json");
    response.end(
      JSON.stringify({
        choices: [{ message: { content: answerTo(messages) } }],
      }),
    );
  }).listen(new URL(assistant).port, "127.0.0.1");
}
