import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import type { Response } from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module.js';
import { setupApp } from '../../src/app.setup.js';
import { GoogleTokenVerifier } from '../../src/auth/google-token.verifier.js';
import type { GoogleProfile } from '../../src/auth/google-token.verifier.js';
import { MailService } from '../../src/mail/mail.service.js';

export type Person = { id: number; email: string; token: string };
type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

export const PASSWORD = 'Test@12345';

export class FakeMail {
  resetLinks: string[] = [];
  codes = new Map<string, string>();
  codesSent = 0;
  rejected: { bookingId: number; refund: boolean }[] = [];
  alerts: number[] = [];
  moneyComesBack: number[] = [];
  locked: string[] = [];
  confirmed: number[] = [];
  cancelled: number[] = [];
  eventCancelled: { bookingId: number; refund: string; reason: string }[] = [];
  postponed: number[] = [];
  cancelRequests: number[] = [];
  cancelAnswers: { to: string; cancelled: boolean }[] = [];
  organizerRequests: { admins: string[]; email: string }[] = [];
  organizerAnswers: {
    to: string;
    passwordLink?: string;
    rejectReason?: string;
  }[] = [];

  async sendWelcome(): Promise<void> {}

  sendBookingConfirmation(mail: { bookingId: number }): Promise<void> {
    this.confirmed.push(mail.bookingId);
    return Promise.resolve();
  }

  sendCancellationNotice(mail: { bookingId: number }): Promise<void> {
    this.cancelled.push(mail.bookingId);
    return Promise.resolve();
  }

  sendEventCancelled(
    mails: { bookingId: number; refund: string; reason: string }[],
  ): Promise<void> {
    this.eventCancelled.push(...mails);
    return Promise.resolve();
  }

  sendEventPostponed(mails: { bookingId: number }[]): Promise<void> {
    this.postponed.push(...mails.map((mail) => mail.bookingId));
    return Promise.resolve();
  }

  sendCancelRequest(mail: { resourceId: number }): Promise<void> {
    this.cancelRequests.push(mail.resourceId);
    return Promise.resolve();
  }

  sendCancelAnswer(mail: { to: string; cancelled: boolean }): Promise<void> {
    this.cancelAnswers.push(mail);
    return Promise.resolve();
  }

  sendOrganizerRequest(mail: {
    admins: string[];
    email: string;
  }): Promise<void> {
    this.organizerRequests.push(mail);
    return Promise.resolve();
  }

  sendOrganizerAnswer(mail: {
    to: string;
    passwordLink?: string;
    rejectReason?: string;
  }): Promise<void> {
    this.organizerAnswers.push(mail);
    return Promise.resolve();
  }

  sendEmailCode(mail: { to: string; code: string }): Promise<void> {
    this.codes.set(mail.to, mail.code);
    this.codesSent++;
    return Promise.resolve();
  }

  sendPaymentAlert(mail: { bookingId: number }): Promise<void> {
    this.alerts.push(mail.bookingId);
    return Promise.resolve();
  }

  sendPaymentRejected(mail: {
    bookingId: number;
    refund: boolean;
  }): Promise<void> {
    this.rejected.push(mail);
    return Promise.resolve();
  }

  sendOnlinePaymentAlert(mail: { bookingId: number }): Promise<void> {
    this.alerts.push(mail.bookingId);
    return Promise.resolve();
  }

  sendMoneyComesBack(mail: { bookingId: number }): Promise<void> {
    this.moneyComesBack.push(mail.bookingId);
    return Promise.resolve();
  }

  sendLoginLocked(mail: { to: string }): Promise<void> {
    this.locked.push(mail.to);
    return Promise.resolve();
  }

  sendPasswordReset(mail: { link: string }): Promise<void> {
    this.resetLinks.push(mail.link);
    return Promise.resolve();
  }
}

export class FakeGoogle {
  profiles = new Map<string, GoogleProfile>();

  verify(idToken: string): Promise<GoogleProfile> {
    const profile = this.profiles.get(idToken);
    return profile
      ? Promise.resolve(profile)
      : Promise.reject(new UnauthorizedException('Google login failed'));
  }
}

export class Api {
  private counter = 0;

  private constructor(
    readonly app: NestExpressApplication,
    readonly db: DataSource,
    readonly mail: FakeMail,
    readonly google: FakeGoogle,
  ) {}

  static async start({ realMail = false } = {}): Promise<Api> {
    const mail = new FakeMail();
    const google = new FakeGoogle();
    const builder = Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(GoogleTokenVerifier)
      .useValue(google);
    if (!realMail) {
      builder.overrideProvider(MailService).useValue(mail);
    }
    const module = await builder.compile();
    const app = module.createNestApplication<NestExpressApplication>({
      logger: false,
    });
    setupApp(app);
    await app.listen(0);
    return new Api(app, app.get(DataSource), mail, google);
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
    const verified = await this.call('post', '/auth/verify-email', null, {
      email,
      code: this.mail.codes.get(email),
    });
    expect(verified.status).toBe(200);
    return {
      id: res.body.data.id,
      email,
      token: verified.body.data.accessToken,
    };
  }

  async organizer(admin: Person): Promise<Person> {
    const email = this.newEmail('organizer');
    const res = await this.call('post', '/users', admin, {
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
    const location = await this.call('post', '/locations', organizer, {
      name: `Hall ${Date.now()}-${++this.counter}`,
      city: 'Dhaka',
      address: 'Road 1',
    });
    expect(location.status).toBe(201);
    const start = Date.now() + (options.startsInHours ?? 240) * 3_600_000;
    const event = await this.call('post', '/resources', organizer, {
      locationId: location.body.data.id,
      name: `Show ${this.counter}`,
      type: 'concert',
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(start + 7_200_000).toISOString(),
      capacity: options.capacity ?? 10,
      pricePerTicket: options.price ?? 100.5,
    });
    expect(event.status).toBe(201);
    const id = event.body.data.id as number;
    const map = await this.call('get', `/resources/${id}/seat-map`);
    return {
      id,
      seats: map.body.data.seats.map((seat: { id: number }) => seat.id),
    };
  }

  async hold(who: Person, seatId: number): Promise<number> {
    const res = await this.call('post', '/holds', who, { seatId });
    expect(res.status).toBe(201);
    return res.body.data.id as number;
  }

  async book(who: Person, seatIds: number[]): Promise<number> {
    const holdIds: number[] = [];
    for (const seatId of seatIds) {
      holdIds.push(await this.hold(who, seatId));
    }
    const res = await this.call('post', '/bookings', who, {
      holdIds,
    });
    expect(res.status).toBe(201);
    return res.body.data.id as number;
  }

  async pay(who: Person, bookingId: number): Promise<Response> {
    return await this.call('post', '/payments', who, {
      bookingId,
      paymentMethod: 'card',
    });
  }

  newEmail(name: string): string {
    return `${name}.${Date.now()}.${++this.counter}@example.com`;
  }
}
