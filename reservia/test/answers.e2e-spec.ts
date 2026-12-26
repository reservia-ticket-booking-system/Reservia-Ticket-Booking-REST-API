import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import type { Response } from 'supertest';
import { Api } from './support/api.js';
import type { Person } from './support/api.js';

describe('Answers for the website', () => {
  let api: Api;
  let admin: Person;
  let organizer: Person;
  let customer: Person;

  beforeAll(async () => {
    api = await Api.start();
    admin = await api.admin();
    organizer = await api.organizer(admin);
    customer = await api.customer();
  });

  afterAll(async () => {
    await api.stop();
  });

  const read = async (path: string, who?: Person): Promise<Response> => {
    const res = await api.call('get', path, who);
    expect(res.status).toBe(200);
    return res;
  };
  const row = async (id: number, who: Person, path = '/bookings/me') =>
    (await read(`${path}?limit=100`, who)).body.data.find(
      (booking: { id: number }) => booking.id === id,
    );

  it('shows free seats, price and organizer on the event page', async () => {
    const event = await api.event(organizer, { price: 100.5 });
    await api.hold(customer, event.seats[0]);
    const { data } = (await read(`/resources/${event.id}`)).body;
    expect(data).toMatchObject({
      availableSeats: 9,
      pricePerTicket: 100.5,
      organizer: { id: organizer.id, name: 'Test Organizer' },
    });
    expect(Object.keys(data.organizer)).toEqual(['id', 'name']);
  });

  it('follows a booking in the list from the hold to the ticket', async () => {
    const event = await api.event(organizer, { price: 250 });
    const id = await api.book(customer, [event.seats[3], event.seats[1]]);
    const waiting = await row(id, customer);
    expect(waiting).toMatchObject({
      status: 'pending',
      totalAmount: 500,
      seatNumbers: ['A2', 'A4'],
      lastPayment: null,
    });
    expect(waiting.remainingSeconds).toBeGreaterThan(890);
    expect(waiting.remainingSeconds).toBeLessThanOrEqual(900);
    expect(waiting.resource.location.name).toMatch(/^Hall/);

    const send = async (transactionId: string) => {
      const paid = await api.call('post', '/payments/bkash', customer, {
        bookingId: id,
        transactionId,
        senderNumber: '01711223344',
      });
      expect(paid.status).toBe(201);
      return paid.body.data.id as number;
    };
    const code = Date.now().toString(36).toUpperCase().slice(-7);
    const first = await send(`A${code}1`);
    const review = await row(id, customer);
    expect(review).toMatchObject({
      status: 'review',
      lastPayment: { id: first, status: 'pending', paymentMethod: 'bkash' },
    });
    expect(review.remainingSeconds).toBeGreaterThan(11 * 3600);

    await api.call('patch', `/payments/${first}/reject`, admin, {
      reason: 'Wrong ID',
      moneyReceived: false,
    });
    expect(await row(id, customer)).toMatchObject({
      status: 'pending',
      lastPayment: { id: first, status: 'rejected', note: 'Wrong ID' },
    });

    const second = await send(`B${code}2`);
    await api.call('patch', `/payments/${second}/confirm`, admin);
    const done = {
      status: 'confirmed',
      seatNumbers: ['A2', 'A4'],
      expiresAt: null,
      remainingSeconds: null,
      lastPayment: { id: second, status: 'completed' },
    };
    expect(await row(id, customer)).toMatchObject(done);
    expect(await row(id, organizer, '/bookings')).toMatchObject(done);
    expect((await read(`/bookings/${id}`, customer)).body.data).toMatchObject({
      ...done,
      tickets: [{ price: 250 }, { price: 250 }],
    });
  });

  it('shows an expired booking without a timer', async () => {
    const event = await api.event(organizer);
    const id = await api.book(customer, [event.seats[0]]);
    await api.db.query(
      `UPDATE seat_holds SET expires_at = now() - interval '1 second'
       WHERE booking_id = $1`,
      [id],
    );
    expect(await row(id, customer)).toMatchObject({
      status: 'expired',
      seatNumbers: ['A1'],
      expiresAt: null,
      remainingSeconds: null,
    });
  });

  it('gives each person only what they need', async () => {
    const event = await api.event(organizer);
    const id = await api.book(customer, [event.seats[0]]);
    await api.pay(customer, id);
    const { data } = (await read(`/bookings/${id}`, customer)).body;
    const { ticketNumber } = data.tickets[0];
    const contact = {
      id: customer.id,
      name: 'Test Customer',
      email: customer.email,
      phoneNumber: null,
    };

    for (const path of [
      `/bookings/${id}`,
      '/bookings/me?limit=100',
      '/tickets/me?limit=100',
      `/tickets/number/${ticketNumber}`,
      `/payments/${data.payments[0].id}`,
      '/holds/active',
    ]) {
      const { text } = await read(path, customer);
      expect(text).not.toContain(organizer.email);
      expect(text).not.toMatch(/isActive|emailVerifiedAt|"role"|deletedAt/);
    }
    expect((await row(id, organizer, '/bookings')).user).toEqual(contact);
    expect(
      (await read(`/tickets/number/${ticketNumber}`, organizer)).body.data
        .booking.user,
    ).toEqual(contact);
    const [log] = (await read('/audit-logs?limit=1', admin)).body.data;
    expect(Object.keys(log.user ?? {})).not.toContain('phoneNumber');
    expect(log).toHaveProperty('newValues');
  });

  it('reads a city letter by letter', async () => {
    await api.event(organizer);
    for (const path of ['/resources', '/locations']) {
      expect((await read(path, admin)).body.meta.total).toBeGreaterThan(0);
      for (const city of ['%5C', '%25', '%5F%25']) {
        const { body } = await read(`${path}?city=${city}`, admin);
        expect(body.meta.total).toBe(0);
      }
    }
  });

  it('refuses a date that cannot be read', async () => {
    const res = await api.call('get', '/audit-logs?from=20260101', admin);
    expect(res.status).toBe(400);
  });

  it('keeps secrets out of the audit log however the path is written', async () => {
    const res = await api.call('post', '/Auth/login', null, {
      email: customer.email,
      password: 'Wrong@12345',
    });
    expect(res.status).toBe(401);
    const saved = await api.call('patch', `/USERS/${customer.id}`, admin, {
      name: 'Nadia Khan',
    });
    expect(saved.status).toBe(200);
    await expect
      .poll(async () => {
        const logs = await api.db.query(
          `SELECT entity_name FROM audit_logs WHERE new_values->>'name' = 'Nadia Khan'`,
        );
        return logs.map((log: { entity_name: string }) => log.entity_name);
      })
      .toEqual(['users']);
    const [{ count }] = await api.db.query(
      `SELECT count(*)::int AS count FROM audit_logs WHERE entity_name ILIKE 'auth'`,
    );
    expect(count).toBe(0);
  });

  it('describes every answer and every error in the API docs', () => {
    const document = SwaggerModule.createDocument(
      api.app,
      new DocumentBuilder().build(),
    );
    const missing: string[] = [];
    for (const [path, methods] of Object.entries(document.paths)) {
      for (const [method, { responses }] of Object.entries(methods)) {
        const good = Object.entries(responses).filter(([code]) => +code < 300);
        const content = Object.values(
          (good[0]?.[1] as { content?: object })?.content ?? {},
        );
        if (good.length !== 1 || content.length === 0) {
          missing.push(`${method} ${path}`);
        }
      }
    }
    expect(missing).toEqual([]);

    const names = Object.keys(document.components?.schemas ?? {});
    const used = JSON.stringify(document).matchAll(
      /"#\/components\/schemas\/(.*?)"/g,
    );
    const unknown = [...used].filter(([, name]) => !names.includes(name));
    expect(unknown.map(([ref]) => ref)).toEqual([]);
    expect(names).toEqual(expect.arrayContaining(['Place', 'PersonContact']));
  });
});
