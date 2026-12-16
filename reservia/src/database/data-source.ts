import 'dotenv/config';
import { DataSource } from 'typeorm';
import { ENTITIES_GLOB, MIGRATIONS_GLOB } from './typeorm.paths.js';

// Used by the TypeORM CLI (npm run migration:*). The app itself connects
// through TypeOrmModule in app.module.ts with the same entities and
// migrations.
export default new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: Number(process.env.DATABASE_PORT ?? 5432),
  username: process.env.DATABASE_USERNAME ?? 'postgres',
  password: process.env.DATABASE_PASSWORD ?? 'postgres',
  database: process.env.DATABASE_NAME ?? 'reservia_db',
  entities: [ENTITIES_GLOB],
  migrations: [MIGRATIONS_GLOB],
  migrationsTableName: 'migrations',
  synchronize: false,
});
