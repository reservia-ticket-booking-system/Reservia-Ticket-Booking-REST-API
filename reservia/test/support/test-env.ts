import 'dotenv/config';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const name = process.env.DATABASE_NAME ?? 'reservia_db';

Object.assign(process.env, {
  NODE_ENV: 'development',
  METRICS_PORT: '0',
  DATABASE_HOST: process.env.DATABASE_HOST ?? 'localhost',
  DATABASE_PORT: process.env.DATABASE_PORT ?? '5432',
  DATABASE_USERNAME: process.env.DATABASE_USERNAME ?? 'postgres',
  DATABASE_PASSWORD: process.env.DATABASE_PASSWORD ?? 'postgres',
  DATABASE_NAME: name.endsWith('_test') ? name : `${name}_test`,
  DATABASE_MIGRATIONS_RUN: 'false',
  JWT_SECRET: 'only-for-tests-only-for-tests-only-for-tests',
  JWT_EXPIRES_IN: '15m',
  SESSION_DAYS: '7',
  ADMIN_SESSION_DAYS: '1',
  LOGIN_TRIES_PER_IP: '5',
  LOGIN_TRIES_PER_ACCOUNT: '20',
  LOGIN_LOCK_MINUTES: '15',
  BCRYPT_SALT_ROUNDS: '8',
  HOLD_DURATION_MINUTES: '15',
  MAX_SEATS_PER_CUSTOMER: '4',
  CANCELLATION_CUTOFF_HOURS: '24',
  CHECK_IN_OPENS_HOURS: '6',
  PASSWORD_RESET_MINUTES: '15',
  EMAIL_CODE_MINUTES: '10',
  GOOGLE_CLIENT_ID: 'test-client',
  BKASH_NUMBER: '01700000000',
  BKASH_ACCOUNT_TYPE: 'personal',
  PAYMENT_REVIEW_HOURS: '12',
  PAYMENT_ALERT_EMAIL: '',
  MOCK_PAYMENTS: 'true',
  STATS_CACHE_SECONDS: '0',
  UPLOAD_DIR: join(tmpdir(), 'reservia-test-uploads'),
  SEED_ADMIN_EMAIL: 'admin@reservia.test',
  SEED_ADMIN_PASSWORD: 'Admin@1234',
  DEMO_FAIL_AFTER_TICKET_INSERT: 'false',
  REDIS_KEY_PREFIX: 'reservia-test:',
  IP_ALLOWLIST: '127.0.0.1,::1',
});
