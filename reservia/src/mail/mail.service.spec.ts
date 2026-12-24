import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import type { Transporter } from 'nodemailer';
import { MailService } from './mail.service.js';

function setUp(sendMail: () => Promise<unknown>) {
  const transport = { sendMail: vi.fn(sendMail), close: vi.fn() };
  const service = new MailService(
    transport as unknown as Transporter,
    new ConfigService({ MAIL_HOST: 'mail.test' }),
  );
  return { service, transport };
}

describe('MailService', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  });

  it('does not throw when a mail cannot be sent', async () => {
    const { service } = setUp(() => Promise.reject(new Error('offline')));
    await expect(service.sendWelcome('a@b.test', 'Ann')).resolves.not.toThrow();
  });

  it('writes names safely into the html', async () => {
    const { service, transport } = setUp(() => Promise.resolve());
    await service.sendWelcome('a@b.test', '<b>Ann</b>');
    const [mail] = transport.sendMail.mock.calls[0] as unknown as [
      { html: string },
    ];
    expect(mail.html).toContain('&lt;b&gt;Ann');
  });

  it('finishes the open mails before the API stops', async () => {
    let finish = () => {};
    const { service, transport } = setUp(
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    const sent = service.sendWelcome('a@b.test', 'Ann');
    const stopped = service.onApplicationShutdown();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(transport.close).not.toHaveBeenCalled();
    finish();
    await Promise.all([sent, stopped]);
    expect(transport.close).toHaveBeenCalledOnce();
  });
});
