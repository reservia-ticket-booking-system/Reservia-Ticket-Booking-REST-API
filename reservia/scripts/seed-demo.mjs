import 'dotenv/config';
import bcrypt from 'bcrypt';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

const PASSWORD = 'Demo@1234';
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

if (process.env.NODE_ENV === 'production') {
  console.error('Demo data is not allowed in production');
  process.exit(1);
}

const client = new pg.Client({
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: Number(process.env.DATABASE_PORT ?? 5432),
  user: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
});

async function insert(table, values) {
  const names = Object.keys(values);
  const marks = names.map((_, i) => `$${i + 1}`).join(', ');
  const { rows } = await client.query(
    `INSERT INTO ${table} (${names.join(', ')}) VALUES (${marks}) RETURNING id`,
    Object.values(values),
  );
  return rows[0].id;
}

const fromNow = (ms) => new Date(Date.now() + ms);

const LOCATIONS = [
  ['Bashundhara Convention Hall', 'Dhaka', 'Kuril, Dhaka', 23.8135, 90.4242],
  ['Lakeside Cinema', 'Dhaka', 'Dhanmondi 27, Dhaka', 23.7561, 90.3742],
  ['Port City Terminal', 'Chattogram', 'Dampara, Chattogram', 22.3569, 91.8123],
];

const EVENTS = [
  ['Monsoon Beats Live', 'concert', 0, 12, 60, 1500, 34],
  ['Indie Night Dhaka', 'concert', 0, 25, 40, 800, 15],
  ['Midnight Premiere', 'movie', 1, 3, 50, 450, 31],
  ['Classic Film Weekend', 'movie', 1, 9, 50, 300, 12],
  ['Chattogram to Dhaka Night Coach', 'bus', 2, 2, 36, 950, 22],
  ["Cox's Bazar Express", 'bus', 2, 7, 36, 1200, 9],
  ['Startup Founders Summit', 'seminar', 0, 18, 80, 600, 25],
  ['Winter Food Carnival', 'other', 0, 30, 100, 200, 18],
];

const DESCRIPTIONS = [
  'Four bands, one stage and the first rain of the season. Doors open an hour before the show.',
  'A small night for new songs. Come early, the front rows fill up fast.',
  'Watch it before everyone else. Popcorn is included with every ticket.',
  'Two old favourites back to back, with a short break in between.',
  'AC coach with one food stop on the way. Be at the counter 30 minutes early.',
  'Straight to the beach. Two bags for each passenger.',
  'Founders talk about what worked and what did not. Lunch and a certificate are included.',
  'Pitha, kebab and live music under one roof. Children under five get in free.',
];

const CUSTOMERS = [
  'Ayesha Rahman',
  'Tanvir Hasan',
  'Nusrat Jahan',
  'Imran Hossain',
  'Farzana Akter',
  'Sajid Karim',
];

async function addUsers() {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const user = (name, email, role, age) =>
    insert('users', {
      name,
      email,
      password_hash: passwordHash,
      role,
      phone_number: '01712345678',
      email_verified_at: fromNow(-age * DAY),
      created_at: fromNow(-age * DAY),
    });
  const organizer = await user(
    'Demo Organizer',
    'organizer@reservia.test',
    'organizer',
    40,
  );
  const customers = [];
  for (const [i, name] of CUSTOMERS.entries()) {
    customers.push(
      await user(name, `customer${i + 1}@reservia.test`, 'customer', 28 - i * 4),
    );
  }
  return { organizer, customers };
}

async function addSeats(resource, capacity) {
  const seats = [];
  for (let i = 0; i < capacity; i++) {
    const row = String.fromCharCode(65 + Math.floor(i / 10));
    const column = (i % 10) + 1;
    seats.push(
      await insert('seats', {
        resource_id: resource,
        seat_number: `${row}${column}`,
        row_letter: row,
        column_number: column,
        is_accessible: i < 2,
      }),
    );
  }
  return seats;
}

async function addBooking(number, resource, price, seats, customers) {
  const refunded = number % 9 === 8;
  const madeAt = fromNow(
    -((number * 7) % 27) * DAY - (1 + (number % 5)) * HOUR,
  );
  const customer = customers[number % customers.length];
  const amount = price * seats.length;
  const booking = await insert('bookings', {
    user_id: customer,
    resource_id: resource,
    total_amount: amount,
    status: refunded ? 'cancelled' : 'confirmed',
    created_at: madeAt,
  });
  if (number % 11 === 10) {
    await insert('payments', {
      booking_id: booking,
      amount,
      payment_method: 'card',
      status: 'failed',
      created_at: madeAt,
    });
  }
  await insert('payments', {
    booking_id: booking,
    amount,
    payment_method: ['card', 'mobile', 'cash'][number % 3],
    transaction_id: `DEMO-${randomUUID()}`,
    status: refunded ? 'refunded' : 'completed',
    paid_at: madeAt,
    created_at: madeAt,
  });
  for (const seat of seats) {
    await insert('seat_holds', {
      user_id: customer,
      seat_id: seat,
      booking_id: booking,
      status: refunded ? 'cancelled' : 'completed',
      expires_at: new Date(madeAt.getTime() + 15 * 60_000),
      created_at: madeAt,
    });
    const code = randomBytes(4).toString('hex').toUpperCase();
    await insert('tickets', {
      booking_id: booking,
      seat_id: seat,
      ticket_number: `RSV-${code.slice(0, 4)}-${code.slice(4)}`,
      price,
      status: refunded ? 'cancelled' : 'issued',
      created_at: madeAt,
    });
  }
}

async function addEverything() {
  const { organizer, customers } = await addUsers();
  const locations = [];
  for (const [name, city, address, latitude, longitude] of LOCATIONS) {
    locations.push(
      await insert('locations', {
        name,
        city,
        address,
        latitude,
        longitude,
        created_by: organizer,
      }),
    );
  }

  let bookings = 0;
  for (const [i, [name, type, place, inDays, capacity, price, sold]] of EVENTS.entries()) {
    const resource = await insert('resources', {
      name,
      description: DESCRIPTIONS[i],
      type,
      location_id: locations[place],
      organizer_id: organizer,
      starts_at: fromNow(inDays * DAY + 6 * HOUR),
      ends_at: fromNow(inDays * DAY + 9 * HOUR),
      capacity,
      seats_per_row: 10,
      price_per_ticket: price,
      created_at: fromNow(-30 * DAY),
    });
    const seats = await addSeats(resource, capacity);
    let next = 0;
    while (next < sold) {
      const count = Math.min(1 + (bookings % 3), sold - next);
      await addBooking(
        bookings,
        resource,
        price,
        seats.slice(next, next + count),
        customers,
      );
      next += count;
      bookings++;
    }
  }
  return bookings;
}

await client.connect();
try {
  await client.query('BEGIN');
  const existing = await client.query('SELECT 1 FROM users WHERE email = $1', [
    'organizer@reservia.test',
  ]);
  if (existing.rowCount > 0) {
    await client.query('ROLLBACK');
    console.log('Demo data is already there, nothing changed');
  } else {
    const bookings = await addEverything();
    await client.query('COMMIT');
    console.log(
      `Added ${EVENTS.length} events, ${CUSTOMERS.length} customers and ${bookings} bookings`,
    );
    console.log(
      `Log in as organizer@reservia.test or customer1@reservia.test with ${PASSWORD}`,
    );
  }
} catch (error) {
  await client.query('ROLLBACK');
  console.error(`Demo data was not added: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
