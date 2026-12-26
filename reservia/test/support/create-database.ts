import './test-env.js';
import { execSync } from 'node:child_process';
import pg from 'pg';

export default async function createDatabase(): Promise<void> {
  const name = process.env.DATABASE_NAME ?? '';
  if (!/^\w+_test$/.test(name)) {
    throw new Error(`Refusing to recreate the database "${name}"`);
  }
  const client = new pg.Client({
    host: process.env.DATABASE_HOST,
    port: Number(process.env.DATABASE_PORT),
    user: process.env.DATABASE_USERNAME,
    password: process.env.DATABASE_PASSWORD,
    database: 'postgres',
  });
  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
  await client.query(`CREATE DATABASE "${name}"`);
  await client.end();
  execSync('npm run migration:run', { stdio: 'pipe', env: process.env });
}
