import { createServer } from 'node:net';
import type { Server, Socket } from 'node:net';

export type ReceivedMail = { to: string; subject: string };

export class MailServer {
  readonly mails: ReceivedMail[] = [];
  readonly tries: string[] = [];
  refuse: (to: string) => string | null = () => null;
  silent = false;
  private server: Server | null = null;
  private readonly sockets = new Set<Socket>();

  async start(): Promise<void> {
    const server = createServer((socket) => this.talk(socket));
    this.server = server;
    await new Promise<void>((done) => {
      server.listen(39118, '127.0.0.1', done);
    });
  }

  async stop(): Promise<void> {
    const server = this.server;
    this.server = null;
    if (!server) {
      return;
    }
    const closed = new Promise((done) => server.close(done));
    this.sockets.forEach((socket) => socket.destroy());
    await closed;
  }

  subjects(to: string): string[] {
    return this.mails
      .filter((mail) => mail.to === to)
      .map((mail) => mail.subject);
  }

  private talk(socket: Socket): void {
    this.sockets.add(socket);
    let waiting = '';
    let to = '';
    let letter: string[] | null = null;
    const say = (line: string) => socket.write(`${line}\r\n`);

    const answer = (line: string) => {
      if (letter) {
        if (line !== '.') {
          letter.push(line);
          return;
        }
        const text = letter.join('\r\n').replace(/\r\n[ \t]+/g, ' ');
        const subject = /^Subject: (.*)$/m.exec(text)?.[1].trim() ?? '';
        letter = null;
        this.mails.push({ to, subject });
        say('250 Kept');
        return;
      }
      const command = line.slice(0, 4).toUpperCase();
      if (command === 'EHLO') {
        say('250-test\r\n250 AUTH PLAIN');
      } else if (command === 'AUTH') {
        say('235 Welcome');
      } else if (command === 'RCPT') {
        to = /<(.+)>/.exec(line)?.[1] ?? '';
        this.tries.push(to);
        if (!this.silent) {
          say(this.refuse(to) ?? '250 OK');
        }
      } else if (command === 'DATA') {
        letter = [];
        say('354 Go on');
      } else {
        say('250 OK');
      }
    };

    socket.on('error', () => socket.destroy());
    socket.on('close', () => this.sockets.delete(socket));
    socket.on('data', (part) => {
      waiting += part.toString();
      const lines = waiting.split('\r\n');
      waiting = lines.pop() ?? '';
      lines.forEach(answer);
    });
    say('220 test');
  }
}
