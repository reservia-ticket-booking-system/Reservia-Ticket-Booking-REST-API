import { createServer as createWebServer } from "node:http";
import { createServer } from "node:net";
import { mailbox, mailPort } from "./settings.mjs";

const mails = [];

function readable(text) {
  const bytes = text
    .replace(/=\r\n/g, "")
    .replace(/=([0-9A-F]{2})/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
  return Buffer.from(bytes, "latin1").toString("utf8");
}

function keep(raw) {
  const to = /^To: .*?([^\s<>]+@[^\s<>]+)/m.exec(raw)?.[1] ?? "";
  const subject = /^Subject: (.*)$/m.exec(raw)?.[1].trim() ?? "";
  mails.push({ to, subject, text: readable(raw) });
}

function answer(command) {
  switch (command.slice(0, 4).toUpperCase()) {
    case "EHLO":
      return "250-mailbox\r\n250 AUTH PLAIN LOGIN";
    case "AUTH":
      return "235 Welcome";
    case "DATA":
      return "354 Go on";
    case "QUIT":
      return "221 Bye";
    default:
      return "250 OK";
  }
}

function receive(socket) {
  let waiting = "";
  let mail = null;

  socket.on("error", () => socket.destroy());
  socket.on("data", (part) => {
    waiting += part.toString("latin1");
    const lines = waiting.split("\r\n");
    waiting = lines.pop() ?? "";

    for (const line of lines) {
      if (mail && line !== ".") {
        mail.push(line);
      } else if (mail) {
        keep(mail.join("\r\n"));
        mail = null;
        socket.write("250 Kept\r\n");
      } else {
        const reply = answer(line);
        if (reply.startsWith("354")) mail = [];
        socket.write(`${reply}\r\n`);
      }
    }
  });
  socket.write("220 mailbox\r\n");
}

export function openMailbox() {
  createServer(receive).listen(mailPort, "127.0.0.1");
  createWebServer((request, response) => {
    const to = new URL(request.url, mailbox).searchParams.get("to");
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify(mails.filter((mail) => mail.to === to)));
  }).listen(new URL(mailbox).port);
}
