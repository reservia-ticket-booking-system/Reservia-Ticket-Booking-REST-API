import { Api } from './support/api.js';

describe('Null values', () => {
  let api: Api;

  beforeAll(async () => {
    api = await Api.start();
  });

  afterAll(async () => {
    await api.stop();
  });

  it('answers 400 instead of failing when a needed field is null', async () => {
    const admin = await api.admin();
    const organizer = await api.organizer(admin);
    const event = await api.event(organizer);
    const answers: Record<string, number> = {};
    for (const [path, body] of [
      [`/users/${organizer.id}`, { name: null }],
      [`/users/${organizer.id}`, { role: null }],
      [`/users/${organizer.id}`, { isActive: null }],
      [`/resources/${event.id}`, { name: null }],
      [`/resources/${event.id}`, { startsAt: null }],
      [`/resources/${event.id}`, { pricePerTicket: null }],
      [`/resources/${event.id}`, { isAvailable: null }],
      [`/seats/${event.seats[0]}`, { rowLetter: null }],
      [`/seats/${event.seats[0]}`, { status: null }],
    ] as [string, object][]) {
      const res = await api.call('patch', path, admin, body);
      answers[`${path.split('/')[1]} ${JSON.stringify(body)}`] = res.status;
    }
    expect(Object.entries(answers).filter(([, code]) => code !== 400)).toEqual(
      [],
    );
  });
});
