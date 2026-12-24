

import 'dotenv/config';

const baseUrl = process.env.BASE_URL ?? 'http://localhost:3000';
const seatId = Number(process.argv[2]);
if (!seatId) {
  console.log('Usage: node scripts/t3-race-demo.mjs <seatId>');
  process.exit(1);
}

async function post(path, body, token) {
  const res = await fetch(baseUrl + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

async function login(email, password) {
  const res = await post('/auth/login', { email, password });
  if (res.status !== 200) {
    console.log(`Could not log in as ${email}: ${res.body.message}`);
    process.exit(1);
  }
  return res.body.data.accessToken;
}

const adminToken = await login(
  process.env.SEED_ADMIN_EMAIL ?? 'admin@reservia.test',
  process.env.SEED_ADMIN_PASSWORD ?? 'Admin@1234',
);

async function newCustomer(name) {
  const email = `${name}${Date.now()}@reservia.test`;
  const password = 'Race@1234';
  await post(
    '/users',
    {
      name: name,
      email: email,
      password: password,
      phoneNumber: '01712345678',
      role: 'customer',
    },
    adminToken,
  );
  return { email, token: await login(email, password) };
}

const first = await newCustomer('racer-one-');
const second = await newCustomer('racer-two-');

const [a, b] = await Promise.all([
  post('/holds', { seatId }, first.token),
  post('/holds', { seatId }, second.token),
]);

console.log(`${first.email}: ${a.status} ${a.body.message}`);
console.log(`${second.email}: ${b.status} ${b.body.message}`);
console.log(
  'Check in pgAdmin: SELECT id, user_id, seat_id, status FROM seat_holds WHERE seat_id = ' +
    seatId +
    ';',
);
