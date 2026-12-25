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

  it('writes the local time of the event', async () => {
    const { service, transport } = setUp(() => Promise.resolve());
    const mail = {
      to: 'a@b.test',
      name: 'Ann',
      bookingId: 1,
      resourceName: 'Show',
      startsAt: new Date('2027-01-31T19:30:00Z'),
      amount: 100,
      ticketNumbers: ['RSV-1'],
    };
    await service.sendBookingConfirmation(mail);
    await service.sendCancellationNotice({ ...mail, refunded: false });
    const sent = transport.sendMail.mock.calls as unknown as [
      { text: string; html: string },
    ][];
    expect(sent).toHaveLength(2);
    for (const [{ text, html }] of sent) {
      expect(text).toMatch(/1 February 2027.*01:30/);
      expect(html).toMatch(/1 February 2027.*01:30/);
    }
  });

  it('tells what happens to the money and the date', async () => {
    const { service, transport } = setUp(() => Promise.resolve());
    const mail = {
      to: 'a@b.test',
      name: 'Ann',
      bookingId: 7,
      resourceName: 'Show',
      startsAt: new Date('2027-01-31T19:30:00Z'),
      reason: 'Rain & <wind>',
      amount: 250,
    };
    await service.sendEventCancelled({ ...mail, refund: 'later' });
    await service.sendEventPostponed({
      ...mail,
      newStartsAt: new Date('2027-02-10T13:00:00Z'),
    });
    const [[cancelled], [postponed]] = transport.sendMail.mock
      .calls as unknown as [{ text: string; html: string }][];
    expect(cancelled.text).toContain('refund of 250.00 will be sent');
    expect(cancelled.text).toContain('Reason: Rain & <wind>');
    expect(cancelled.html).toContain('Rain &amp; &lt;wind&gt;');
    expect(postponed.text).toMatch(/1 February 2027.*01:30.*10 February 2027/);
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
