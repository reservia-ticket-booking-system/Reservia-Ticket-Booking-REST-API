import { ConfigService } from '@nestjs/config';
import type { EntityManager } from 'typeorm';
import type { Mail, MailQueue } from './mail-queue.service.js';
import type { MailSender } from './mail-sender.service.js';
import { MailService } from './mail.service.js';

const manager = {} as EntityManager;

function setUp() {
  const queued: Mail[] = [];
  const queue = {
    add: vi.fn((mails: Mail[]) => {
      queued.push(...mails);
      return Promise.resolve();
    }),
  };
  const sender = { sendNow: vi.fn(() => Promise.resolve()) };
  const service = new MailService(
    queue as unknown as MailQueue,
    sender as unknown as MailSender,
    new ConfigService(),
  );
  return { service, queue, sender, queued };
}

describe('MailService', () => {
  it('never writes a code or a reset link into the queue', async () => {
    const { service, queue, sender } = setUp();
    const mail = { to: 'a@b.test', name: 'Ann', minutes: 10 };
    await service.sendEmailCode({ ...mail, code: '123456' });
    await service.sendPasswordReset({ ...mail, link: 'http://x.test/reset' });
    expect(sender.sendNow).toHaveBeenCalledTimes(2);
    expect(queue.add).not.toHaveBeenCalled();
  });

  it('writes names safely into the html', async () => {
    const { service, queued } = setUp();
    await service.sendWelcome('a@b.test', '<b>Ann</b>', manager);
    expect(queued[0].html).toContain('&lt;b&gt;Ann');
  });

  it('writes the local time of the event', async () => {
    const { service, queued } = setUp();
    const mail = {
      to: 'a@b.test',
      name: 'Ann',
      bookingId: 1,
      resourceName: 'Show',
      startsAt: new Date('2027-01-31T19:30:00Z'),
      amount: 100,
      ticketNumbers: ['RSV-1'],
    };
    await service.sendBookingConfirmation(mail, manager);
    await service.sendCancellationNotice({ ...mail, refunded: false }, manager);
    expect(queued).toHaveLength(2);
    for (const { text, html } of queued) {
      expect(text).toMatch(/1 February 2027.*01:30/);
      expect(html).toMatch(/1 February 2027.*01:30/);
    }
  });

  it('tells what happens to the money and the date', async () => {
    const { service, queued } = setUp();
    const mail = {
      to: 'a@b.test',
      name: 'Ann',
      bookingId: 7,
      resourceName: 'Show',
      startsAt: new Date('2027-01-31T19:30:00Z'),
      reason: 'Rain & <wind>',
      amount: 250,
    };
    await service.sendEventCancelled([{ ...mail, refund: 'later' }], manager);
    await service.sendEventPostponed(
      [{ ...mail, newStartsAt: new Date('2027-02-10T13:00:00Z') }],
      manager,
    );
    const [cancelled, postponed] = queued;
    expect(cancelled.text).toContain('refund of 250.00 will be sent');
    expect(cancelled.text).toContain('Reason: Rain & <wind>');
    expect(cancelled.html).toContain('Rain &amp; &lt;wind&gt;');
    expect(postponed.text).toMatch(/1 February 2027.*01:30.*10 February 2027/);
  });

  it('writes an organizer request to every admin', async () => {
    const { service, queued } = setUp();
    await service.sendOrganizerRequest(
      {
        admins: ['one@b.test', 'two@b.test'],
        email: 'ann@b.test',
        organizationName: 'Loud & <Live>',
        phoneNumber: '01711223344',
        description: 'Concerts in Dhaka every month.',
      },
      manager,
    );
    expect(queued.map((mail) => mail.to)).toEqual(['one@b.test', 'two@b.test']);
    for (const { text, html } of queued) {
      expect(text).toContain('01711223344');
      expect(text).toContain('/admin/organizer-requests');
      expect(html).toContain('Loud &amp; &lt;Live&gt;');
    }
  });

  it('tells the organizer how the request ended', async () => {
    const { service, queued } = setUp();
    const mail = { to: 'a@b.test', organizationName: 'Loud Live' };
    await service.sendOrganizerAnswer(
      { ...mail, passwordLink: 'https://a.test/reset?token=abc', days: 7 },
      manager,
    );
    await service.sendOrganizerAnswer(
      { ...mail, rejectReason: 'The phone number is wrong' },
      manager,
    );
    expect(queued[0].text).toContain('https://a.test/reset?token=abc');
    expect(queued[0].text).not.toContain('Reason:');
    expect(queued[1].text).toContain('Reason: The phone number is wrong');
    expect(queued[1].text).toContain('/sell');
  });
});
