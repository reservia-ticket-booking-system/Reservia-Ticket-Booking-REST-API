import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { database } from "../setup/settings.mjs";

const home = resolve("../reservia");
const load = createRequire(join(home, "package.json"));

export async function endHoldsOf(eventId: number) {
  process.loadEnvFile(join(home, ".env"));
  const { Client } = load("pg");
  const client = new Client({
    host: process.env.DATABASE_HOST,
    port: Number(process.env.DATABASE_PORT ?? 5432),
    user: process.env.DATABASE_USERNAME,
    password: process.env.DATABASE_PASSWORD,
    database,
  });
  await client.connect();
  await client.query(
    `UPDATE seat_holds SET expires_at = now() - interval '1 second'
     WHERE seat_id IN (SELECT id FROM seats WHERE resource_id = $1)`,
    [eventId],
  );
  await client.end();
}
