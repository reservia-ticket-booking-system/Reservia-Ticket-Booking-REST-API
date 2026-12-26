import { Api } from './support/api.js';
import type { Person } from './support/api.js';
import { TicketCode } from '../src/tickets/ticket-code.service.js';

describe('bKash messages', () => {
  let api: Api;
  let admin: Person;
  let customer: Person;
  let seats: number[];
  let run: string;

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
    customer = await api.customer();
    seats = (await api.event(await api.organizer(admin), { price: 1250.5 }))
      .seats;
  });

  beforeEach(() => {
    run = Date.now().toString(36).toUpperCase().slice(-8);
  });

  afterAll(async () => {
    await api.stop();
  });

  const submit = async (trx: string, sender = '01711223344') => {
    const who = await api.customer();
    const bookingId = await api.book(who, [seats.pop() as number]);
    const res = await api.call('post', '/payments/bkash', who, {
      bookingId,
      transactionId: trx,
      senderNumber: sender,
    });
    expect(res.status).toBe(201);
    return { bookingId, paymentId: res.body.data.id as number };
  };
  const sms = (trx: string, amount = '1,250.50', from = '01711223344') =>
    `You have received Tk ${amount} from ${from}.Ref ticket. Fee Tk 0.00. Balance Tk 9,999.00. TrxID ${trx} at 24/12/2026 20:10`;
  const match = async (messages: string, who: Person | null = admin) =>
    await api.call('post', '/payments/bkash/match', who, { messages });

  it('confirms the right ones and explains the others', async () => {
    const good = await submit(`AA${run}`, '+8801711223344');
    const cheap = await submit(`BB${run}`);
    const stranger = await submit(`CC${run}`);
    const res = await match(
      [
        sms(`AA${run}`),
        sms(`BB${run}`, '1,250.00'),
        sms(`CC${run}`, '1,250.50', '01899999999'),
        sms(`DD${run}`),
        `Send Money Tk 5.00 to 01811223344 successful. Fee Tk 0.00. Balance Tk 1.00. TrxID EE${run} at 24/12/2026 20:12`,
        sms(`AA${run}`),
      ].join('\n'),
    );
    expect(res.status).toBe(200);
    expect(res.body.data.confirmed).toBe(1);
    const results = res.body.data.results as {
      result: string;
      paymentId: number | null;
      bookingId: number | null;
    }[];
    expect(results.map(({ result, paymentId }) => [result, paymentId])).toEqual(
      [
        ['confirmed', good.paymentId],
        ['amount_differs', cheap.paymentId],
        ['sender_differs', stranger.paymentId],
        ['not_found', null],
        ['unreadable', null],
        ['already_checked', good.paymentId],
      ],
    );

    const booking = await api.call('get', `/bookings/${good.bookingId}`, admin);
    expect(booking.body.data.status).toBe('confirmed');
    expect(api.mail.confirmed).toContain(good.bookingId);
    const waiting = await api.call(
      'get',
      `/payments/${cheap.paymentId}`,
      admin,
    );
    expect(waiting.body.data.status).toBe('pending');
    const logs = await api.db.query(
      `SELECT action, new_values::text AS text FROM audit_logs WHERE entity_name = 'payments' AND entity_id = $1 AND action = 'CONFIRM'`,
      [String(good.paymentId)],
    );
    expect(logs).toHaveLength(1);
    const [{ count }] = await api.db.query(
      `SELECT count(*)::int FROM audit_logs WHERE new_values::text LIKE '%Balance%'`,
    );
    expect(count).toBe(0);
  });

  it('says why a payment could not be confirmed', async () => {
    const late = await submit(`FF${run}`);
    await api.db.query(
      `UPDATE resources SET starts_at = now() - interval '1 minute' WHERE id = (SELECT resource_id FROM bookings WHERE id = $1)`,
      [late.bookingId],
    );
    const res = await match(sms(`FF${run}`));
    expect(res.body.data).toMatchObject({
      confirmed: 0,
      results: [{ result: 'not_confirmed', paymentId: late.paymentId }],
    });
    expect(res.body.data.results[0].message).toMatch(/no longer free/);
  });

  it('is for admins and needs a real message', async () => {
    expect((await match(sms(`GG${run}`), customer)).status).toBe(403);
    expect((await match(sms(`GG${run}`), null)).status).toBe(401);
    expect((await match('hello, how are you?')).status).toBe(400);
    expect((await match('x'.repeat(20_001))).status).toBe(400);
    const many = Array.from({ length: 51 }, () => sms(`GG${run}`)).join('\n');
    expect((await match(many)).status).toBe(400);
  });
});

describe('Ticket codes', () => {
  let api: Api;
  let admin: Person;
  let organizer: Person;
  let customer: Person;
  let codes: TicketCode;
  let eventId: number;
  let tickets: { id: number; ticketNumber: string }[];

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
    organizer = await api.organizer(admin);
    customer = await api.customer();
    codes = api.app.get(TicketCode);
    const event = await api.event(organizer, { startsInHours: 5 });
    eventId = event.id;
    const paid = await api.pay(
      customer,
      await api.book(customer, event.seats.slice(0, 4)),
    );
    tickets = paid.body.data.booking.tickets;
  });

  afterAll(async () => {
    await api.stop();
  });

  const scan = async (code: string, who = organizer, resourceId = eventId) =>
    await api.call('post', '/tickets/scan', who, { code, resourceId });
  const key = async (id: number, who = customer) =>
    await api.call('get', `/tickets/${id}/code-key`, who);

  it('lets the phone make the same code without the server', async () => {
    const res = await key(tickets[0].id);
    expect(res.status).toBe(200);
    const {
      key: secret,
      stepSeconds,
      serverTime,
      ticketNumber,
    } = res.body.data;
    expect(Math.abs(serverTime - Date.now())).toBeLessThan(5000);
    const text = new TextEncoder();
    const step = Math.floor(serverTime / 1000 / stepSeconds);
    const hmac = await crypto.subtle.importKey(
      'raw',
      text.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const signature = await crypto.subtle.sign(
      'HMAC',
      hmac,
      text.encode(`${ticketNumber}.${step}`),
    );
    const mark = Buffer.from(signature).subarray(0, 16).toString('base64url');
    const res2 = await scan(`RSV1.${ticketNumber}.${step}.${mark}`);
    expect(res2.status).toBe(200);
    expect(res2.body.data).toMatchObject({
      ticketNumber,
      seatNumber: 'A1',
      customerName: 'Test Customer',
    });
    const again = await scan(codes.create(ticketNumber));
    expect(again.status).toBe(409);
    expect(again.body.message).toMatch(/already used at \d+ \w+,? \d\d:\d\d/);
    expect((await key(tickets[0].id)).status).toBe(409);
    const [log] = await api.db.query(
      `SELECT new_values FROM audit_logs WHERE entity_name = 'tickets' AND entity_id = $1`,
      [String(tickets[0].id)],
    );
    expect(log.new_values.method).toBe('code');
  });

  it('refuses a screenshot, but forgives a slow scan', async () => {
    const number = tickets[1].ticketNumber;
    const old = await scan(codes.create(number, Date.now() - 90_000));
    expect(old.status).toBe(409);
    expect(old.body.message).toMatch(/screenshot/);
    const future = await scan(codes.create(number, Date.now() + 90_000));
    expect(future.status).toBe(409);
    const slow = await scan(codes.create(number, Date.now() - 20_000));
    expect(slow.status).toBe(200);
  });

  it('refuses made-up codes', async () => {
    const { ticketNumber } = tickets[2];
    const good = codes.create(ticketNumber);
    const [, , step, mark] = good.split('.');
    for (const code of [
      'hello',
      ticketNumber,
      `${good}x`,
      `RSV1.${ticketNumber}.${Number(step) + 1}.${mark}`,
      `RSV1.${tickets[3].ticketNumber}.${step}.${mark}`,
      `RSV1.${ticketNumber}.${step}.${'A'.repeat(22)}`,
      `RSV1.${ticketNumber}.${step}.${mark.slice(1)}é`,
    ]) {
      const res = await scan(code);
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('This is not a Reservia ticket');
    }
    expect((await scan('x'.repeat(101))).status).toBe(400);
    expect((await scan(codes.create('RSV-0000-0000'))).status).toBe(404);
  });

  it('works only at the gate of the right event', async () => {
    const { ticketNumber } = tickets[2];
    const other = await api.organizer(admin);
    const second = await api.event(organizer);
    expect((await scan(codes.create(ticketNumber), other)).status).toBe(403);
    expect((await scan(codes.create(ticketNumber), customer)).status).toBe(403);
    const wrong = await scan(codes.create(ticketNumber), organizer, second.id);
    expect(wrong.status).toBe(409);
    expect(wrong.body.message).toMatch(/This ticket is for Show/);
    const both = await Promise.all(
      Array.from({ length: 6 }, () => scan(codes.create(ticketNumber))),
    );
    expect(both.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      200, 409, 409, 409, 409, 409,
    ]);
  });

  it('opens the gate only some hours before the start', async () => {
    const event = await api.event(organizer, { startsInHours: 7 });
    const paid = await api.pay(
      customer,
      await api.book(customer, event.seats.slice(0, 2)),
    );
    const [first, second] = paid.body.data.booking.tickets;
    const early = async (who: Person) => [
      await scan(codes.create(first.ticketNumber), who, event.id),
      await api.call('patch', `/tickets/${first.id}/use`, who),
    ];
    for (const res of [...(await early(organizer)), ...(await early(admin))]) {
      expect([res.status, res.body.code]).toEqual([409, 'CHECK_IN_NOT_OPEN']);
      expect(res.body.message).toMatch(/opens at \d+ \w+,? \d\d:\d\d/);
    }
    expect((await key(first.id)).status).toBe(200);

    await api.db.query(
      `UPDATE resources SET starts_at = now() + interval '5 hours 59 minutes' WHERE id = $1`,
      [event.id],
    );
    const code = codes.create(first.ticketNumber);
    expect((await scan(code, organizer, event.id)).status).toBe(200);
    const use = `/tickets/${second.id}/use`;
    expect((await api.call('patch', use, organizer)).status).toBe(200);

    await api.db.query(
      `UPDATE resources SET starts_at = now() + interval '3 days', ends_at = now() + interval '4 days' WHERE id = $1`,
      [event.id],
    );
    const [scanned, byHand] = await early(organizer);
    expect(scanned.body.code).toBe('TICKET_USED');
    expect(byHand.body.code).toBe('TICKET_USED');
  });

  it('gives the key only to the owner, while the ticket is good', async () => {
    const [, , , last] = tickets;
    expect((await key(last.id, await api.customer())).status).toBe(403);
    expect((await key(last.id, organizer)).status).toBe(403);
    expect((await key(99999999)).status).toBe(404);
    const byHand = await api.call(
      'patch',
      `/tickets/${last.id}/use`,
      organizer,
    );
    expect(byHand.status).toBe(200);
    expect((await scan(codes.create(last.ticketNumber))).status).toBe(409);
    const twice = await api.call('patch', `/tickets/${last.id}/use`, organizer);
    expect(twice.status).toBe(409);
  });
});
