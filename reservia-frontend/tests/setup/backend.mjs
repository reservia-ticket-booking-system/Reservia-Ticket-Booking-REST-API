import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { openAssistant } from "./assistant.mjs";
import { openGateway } from "./gateway.mjs";
import { googleKey, openGoogle } from "./google.mjs";
import { openMailbox } from "./mailbox.mjs";
import {
  admin,
  api,
  assistant,
  bkashNumber,
  gateway,
  googleClientId,
  mailPort,
  questionsPerDay,
  site,
} from "./settings.mjs";

const home = resolve(import.meta.dirname, "../../../reservia");
const database = "reservia_website_test";
const keyPrefix = "reservia-website-test:";

for (const needed of [".env", "node_modules", "dist/main.js"]) {
  if (existsSync(join(home, needed))) continue;
  console.error(
    `reservia/${needed} is missing. Set up the backend first: npm install, .env, npm run build.`,
  );
  process.exit(1);
}

process.loadEnvFile(join(home, ".env"));

const env = {
  ...process.env,
  NODE_ENV: "test",
  PORT: new URL(api).port,
  DATABASE_NAME: database,
  DATABASE_MIGRATIONS_RUN: "false",
  REDIS_KEY_PREFIX: keyPrefix,
  UPLOAD_DIR: join(tmpdir(), "reservia-website-test"),
  FRONTEND_URL: site,
  TRUST_PROXY: "1",
  SEED_ADMIN_EMAIL: admin.email,
  SEED_ADMIN_PASSWORD: admin.password,
  BKASH_NUMBER: bkashNumber,
  SSLCOMMERZ_STORE_ID: "tests",
  SSLCOMMERZ_STORE_PASSWORD: "tests",
  SSLCOMMERZ_URL: gateway,
  GOOGLE_CLIENT_ID: googleClientId,
  GOOGLE_TEST_KEY: googleKey,
  CHAT_API_KEY: "tests",
  CHAT_API_URL: `${assistant}/v1`,
  CHAT_MODEL: "tests",
  CHAT_DAILY_LIMIT: "1000",
  CHAT_DAILY_LIMIT_PER_PERSON: String(questionsPerDay),
  PAYMENT_ALERT_EMAIL: "payments@reservia.test",
  MAIL_HOST: "127.0.0.1",
  MAIL_PORT: String(mailPort),
  MAIL_USER: "tests",
  MAIL_PASSWORD: "tests",
  MAIL_FROM: "tests@reservia.test",
  STATS_CACHE_SECONDS: "0",
  CHECK_IN_OPENS_HOURS: "8760",
  RATE_LIMIT_MAX_REQUESTS: "100000",
  RATE_LIMIT_MAX_REQUESTS_PER_IP: "100000",
  RATE_LIMIT_AUTH_MAX_REQUESTS: "100000",
};

const load = createRequire(join(home, "package.json"));

async function makeEmptyDatabase() {
  const { Client } = load("pg");
  const client = new Client({
    host: env.DATABASE_HOST,
    port: Number(env.DATABASE_PORT ?? 5432),
    user: env.DATABASE_USERNAME,
    password: env.DATABASE_PASSWORD,
    database: "postgres",
  });
  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS ${database} WITH (FORCE)`);
  await client.query(`CREATE DATABASE ${database}`);
  await client.end();
}

async function forgetOldKeys() {
  const { Redis } = load("ioredis");
  const redis = new Redis({
    host: env.REDIS_HOST,
    port: Number(env.REDIS_PORT ?? 6379),
    password: env.REDIS_PASSWORD || undefined,
    db: Number(env.REDIS_DB ?? 0),
  });
  for await (const keys of redis.scanStream({ match: `${keyPrefix}*` })) {
    if (keys.length > 0) await redis.del(keys);
  }
  await redis.quit();
}

function run(...command) {
  const { status } = spawnSync(process.execPath, command, {
    cwd: home,
    env,
    stdio: ["ignore", "ignore", "inherit"],
  });
  if (status !== 0) process.exit(1);
}

await Promise.all([makeEmptyDatabase(), forgetOldKeys()]);
run("node_modules/typeorm/cli.js", "migration:run", "-d", "dist/database/data-source.js");
run("scripts/seed-demo.mjs");
openMailbox();
openGoogle();
openAssistant();
openGateway();

const trustTestGoogle = new URL("trust-test-google.mjs", import.meta.url).href;
const start = ["--import", trustTestGoogle, "dist/main.js"];
const backend = spawn(process.execPath, start, {
  cwd: home,
  env,
  stdio: ["ignore", "ignore", "inherit"],
});
backend.on("exit", (code) => process.exit(code ?? 1));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => backend.kill());
}
