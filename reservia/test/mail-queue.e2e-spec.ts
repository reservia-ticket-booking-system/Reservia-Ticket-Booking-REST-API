import { MailSender } from '../src/mail/mail-sender.service.js';
import { MailService } from '../src/mail/mail.service.js';
import { Api, PASSWORD } from './support/api.js';
import type { Person } from './support/api.js';
import { MailServer } from './support/mail-server.js';

type Row = { to_address: string; attempts: number; minutes: number };

describe('Mails that wait and are tried again', () => {
  const post = new MailServer();
  let api: Api;
  let admin: Person;
  let organizer: Person;

  const begin = async () => {
    api = await Api.start({ realMail: true });
    admin = await api.admin();
  };

  beforeAll(async () => {
    await post.start();
    await begin();
    await api.db.query('DELETE FROM queued_mails');
    organizer = await api.organizer(admin);
  });

  beforeEach(() => {
    post.refuse = () => null;
    post.silent = false;
  });

  afterAll(async () => {
    await api.stop();
    await post.stop();
  });

  const register = async (name: string): Promise<string> => {
    const email = api.newEmail(name);
    const res = await api.call('post', '/auth/register', null, {
      name: 'Test Customer',
      email,
      password: PASSWORD,
    });
    expect(res.status).toBe(201);
    return email;
  };
  const codeOf = async (email: string) =>
    await vi.waitFor(
      () => {
        const code = /^\d{6}/.exec(post.subjects(email)[0] ?? '')?.[0];
        expect(code).toBeDefined();
        return code;
      },
      { timeout: 6000 },
    );
  const customer = async (name: string): Promise<Person> => {
    const email = await register(name);
    const res = await api.call('post', '/auth/verify-email', null, {
      email,
      code: await codeOf(email),
    });
    expect(res.status).toBe(200);
    await arrives(email, 'Welcome to Reservia');
    return { id: 0, email, token: res.body.data.accessToken as string };
  };
  const lookNow = async () => await api.app.get(MailSender).sendWaiting();
  const arrives = async (email: string, subject: string) => {
    await lookNow();
    await vi.waitFor(() => expect(post.subjects(email)).toContain(subject), {
      timeout: 6000,
    });
  };
  const waiting = async (email: string): Promise<Row | undefined> => {
    const [row] = await api.db.query<Row[]>(
      `SELECT to_address, attempts,
              extract(epoch FROM next_try_at - now())::float / 60 AS minutes
       FROM queued_mails WHERE to_address = $1`,
      [email],
    );
    return row;
  };
  const isTried = async (email: string) => {
    await lookNow();
    return await vi.waitFor(
      async () => {
        const row = await waiting(email);
        expect(row?.attempts).toBe(1);
        expect(row?.minutes).toBeLessThan(9);
        return row;
      },
      { timeout: 6000 },
    );
  };
  const makeDue = async (email: string) => {
    await api.db.query(
      `UPDATE queued_mails SET next_try_at = now() - interval '1 day' WHERE to_address = $1`,
      [email],
    );
    await lookNow();
  };

  it('keeps nothing after a mail was sent', async () => {
    const person = await customer('normal');
    const event = await api.event(organizer);
    const booking = await api.book(person, [event.seats[0]]);
    expect((await api.pay(person, booking)).status).toBe(201);
    await arrives(person.email, `Reservia booking #${booking} confirmed`);
    await vi.waitFor(async () =>
      expect(await waiting(person.email)).toBeUndefined(),
    );
  });

  it('waits when an address says later, others still get theirs', async () => {
    const late = await customer('late');
    const other = await customer('other');
    const event = await api.event(organizer);
    const lateBooking = await api.book(late, [event.seats[0]]);
    const otherBooking = await api.book(other, [event.seats[1]]);
    post.refuse = (to) => (to === late.email ? '451 4.3.0 Later' : null);
    await api.pay(late, lateBooking);
    const row = await isTried(late.email);
    expect(row?.minutes).toBeGreaterThan(0.5);
    await api.pay(other, otherBooking);
    await arrives(other.email, `Reservia booking #${otherBooking} confirmed`);

    post.refuse = () => null;
    await makeDue(late.email);
    await arrives(late.email, `Reservia booking #${lateBooking} confirmed`);
  });

  it('gives up on a wrong address and after three days', async () => {
    const wrong = await customer('wrong');
    const old = await customer('old');
    const mails = api.app.get(MailService);
    post.refuse = (to) =>
      to === wrong.email ? '550 5.1.1 No such user' : '451 4.3.0 Later';
    const tries = post.tries.length;
    await mails.sendWelcome(wrong.email, 'Ann', api.db.manager);
    await lookNow();
    await vi.waitFor(() => expect(post.tries.length).toBe(tries + 1), {
      timeout: 6000,
    });
    await vi.waitFor(async () =>
      expect(await waiting(wrong.email)).toBeUndefined(),
    );

    await mails.sendWelcome(old.email, 'Ann', api.db.manager);
    await isTried(old.email);
    await api.db.query(
      `UPDATE queued_mails SET created_at = now() - interval '73 hours'
       WHERE to_address = $1`,
      [old.email],
    );
    await makeDue(old.email);
    await vi.waitFor(
      async () => expect(await waiting(old.email)).toBeUndefined(),
      { timeout: 6000 },
    );
  });

  it('sends the code again after a short failure, never from the database', async () => {
    let refused = 0;
    post.refuse = () => (refused++ === 0 ? '451 4.3.0 Later' : null);
    const email = await register('code');
    await vi.waitFor(() => expect(refused).toBe(1));
    expect(await waiting(email)).toBeUndefined();
    await codeOf(email);
  });

  it('drops the mail when the change itself fails', async () => {
    const mails = api.app.get(MailService);
    const email = api.newEmail('rollback');
    await expect(
      api.db.transaction(async (manager) => {
        await mails.sendWelcome(email, 'Ann', manager);
        throw new Error('stop');
      }),
    ).rejects.toThrow('stop');
    expect(await waiting(email)).toBeUndefined();
  });

  it('answers a payment and a cancel without waiting for the mail server', async () => {
    const person = await customer('silent');
    const event = await api.event(organizer);
    const booking = await api.book(person, [event.seats[0]]);
    post.silent = true;
    const start = Date.now();
    expect((await api.pay(person, booking)).status).toBe(201);
    const cancel = await api.call(
      'patch',
      `/bookings/${booking}/cancel`,
      person,
    );
    expect(cancel.status).toBe(200);
    expect(Date.now() - start).toBeLessThan(2000);
    await post.stop();
    await post.start();
  });

  it('tells everybody about a cancelled event after the mail server and the API were down', async () => {
    const people = [await customer('down1'), await customer('down2')];
    const event = await api.event(organizer);
    for (const [index, person] of people.entries()) {
      await api.book(person, [event.seats[index]]);
    }
    const { name } = (await api.call('get', `/resources/${event.id}`)).body
      .data;
    await post.stop();
    const cancel = await api.call(
      'patch',
      `/resources/${event.id}/cancel`,
      admin,
      { reason: 'The hall is closed' },
    );
    expect(cancel.status).toBe(200);
    await lookNow();
    for (const { email } of people) {
      expect(await waiting(email)).toBeDefined();
    }
    await api.stop();

    await post.start();
    await begin();
    for (const { email } of [...people, organizer]) {
      await api.db.query(
        `UPDATE queued_mails SET next_try_at = now() WHERE to_address = $1`,
        [email],
      );
    }
    for (const { email } of people) {
      await arrives(email, `${name} is cancelled`);
    }
    await arrives(organizer.email, `Your event ${name} is cancelled`);
    expect(post.subjects(people[0].email)).toHaveLength(3);
  });
});
