import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import type { Response } from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module.js';
import { setupApp } from '../../src/app.setup.js';
import { MailService } from '../../src/mail/mail.service.js';

export type Person = { id: number; email: string; token: string };
type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

export const PASSWORD = 'Test@12345';

export class FakeMail {
  resetLinks: string[] = [];
  confirmed: number[] = [];
  cancelled: number[] = [];
  hang = false;

  private async wait(): Promise<void> {
    if (this.hang) {
      await new Promise(() => {});
    }
  }

  async sendWelcome(): Promise<void> {}

  async sendBookingConfirmation(mail: { bookingId: number }): Promise<void> {
    this.confirmed.push(mail.bookingId);
    await this.wait();
  }

  async sendCancellationNotice(mail: { bookingId: number }): Promise<void> {
    this.cancelled.push(mail.bookingId);
    await this.wait();
  }

  sendPasswordReset(mail: { link: string }): Promise<void> {
    this.resetLinks.push(mail.link);
    return Promise.resolve();
  }
}

export class Api {
  private counter = 0;

  private constructor(
    readonly app: NestExpressApplication,
    readonly db: DataSource,
    readonly mail: FakeMail,
  ) {}

  static async start(): Promise<Api> {
    const mail = new FakeMail();
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue(mail)
      .compile();
    const app = module.createNestApplication<NestExpressApplication>({
      logger: false,
    });
    setupApp(app);
    await app.listen(0);
    return new Api(app, app.get(DataSource), mail);
  }

  async stop(): Promise<void> {
    await this.app.close();
  }

  async call(
    method: Method,
    path: string,
    who?: Person | null,
    body?: object,
  ): Promise<Response> {
    const req = request(this.app.getHttpServer())[method](path);
    if (who) {
      req.set('Authorization', `Bearer ${who.token}`);
    }
    return await (body ? req.send(body) : req);
  }

  async login(email: string, password = PASSWORD): Promise<string> {
    const res = await this.call('post', '/auth/login', null, {
      email,
      password,
    });
    expect(res.status).toBe(200);
    return res.body.data.accessToken as string;
  }

  async admin(): Promise<Person> {
    const token = await this.login('admin@reservia.test', 'Admin@1234');
    return { id: 1, email: 'admin@reservia.test', token };
  }

  async customer(): Promise<Person> {
    const email = this.newEmail('customer');
    const res = await this.call('post', '/auth/register', null, {
      name: 'Test Customer',
      email,
      password: PASSWORD,
    });
    expect(res.status).toBe(201);
    return { id: res.body.data.id, email, token: await this.login(email) };
  }

  async organizer(admin: Person): Promise<Person> {
    const email = this.newEmail('organizer');
    const res = await this.call('post', '/users/create-user', admin, {
      name: 'Test Organizer',
      email,
      password: PASSWORD,
      role: 'organizer',
    });
    expect(res.status).toBe(201);
    return { id: res.body.data.id, email, token: await this.login(email) };
  }

  async event(
    organizer: Person,
    options: { startsInHours?: number; capacity?: number; price?: number } = {},
  ): Promise<{ id: number; seats: number[] }> {
    const location = await this.call(
      'post',
      '/locations/create-location',
      organizer,
      { name: `Hall ${++this.counter}`, city: 'Dhaka', address: 'Road 1' },
    );
    const start = Date.now() + (options.startsInHours ?? 240) * 3_600_000;
    const event = await this.call(
      'post',
      '/resources/create-resource',
      organizer,
      {
        locationId: location.body.data.id,
        name: `Show ${this.counter}`,
        type: 'concert',
        startsAt: new Date(start).toISOString(),
        endsAt: new Date(start + 7_200_000).toISOString(),
        capacity: options.capacity ?? 10,
        pricePerTicket: options.price ?? 100.5,
      },
    );
    expect(event.status).toBe(201);
    const id = event.body.data.id as number;
    const map = await this.call('get', `/resources/${id}/seat-map`);
    return {
      id,
      seats: map.body.data.seats.map((seat: { id: number }) => seat.id),
    };
  }

  async hold(who: Person, seatId: number): Promise<number> {
    const res = await this.call('post', '/holds/create-hold', who, { seatId });
    expect(res.status).toBe(201);
    return res.body.data.id as number;
  }

  async book(who: Person, seatIds: number[]): Promise<number> {
    const holdIds: number[] = [];
    for (const seatId of seatIds) {
      holdIds.push(await this.hold(who, seatId));
    }
    const res = await this.call('post', '/bookings/create-booking', who, {
      holdIds,
    });
    expect(res.status).toBe(201);
    return res.body.data.id as number;
  }

  async pay(who: Person, bookingId: number): Promise<Response> {
    return await this.call('post', '/payments/create-payment', who, {
      bookingId,
      paymentMethod: 'card',
    });
  }

  private newEmail(name: string): string {
    return `${name}.${Date.now()}.${++this.counter}@example.com`;
  }
}
