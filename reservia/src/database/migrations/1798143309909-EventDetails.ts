import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventDetails1798143309909 implements MigrationInterface {
  name = 'EventDetails1798143309909';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "resources"
            ADD "description" text
        `);
    await queryRunner.query(`
            ALTER TABLE "resources"
            ADD "poster_url" character varying(200)
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "resources" DROP COLUMN "poster_url"
        `);
    await queryRunner.query(`
            ALTER TABLE "resources" DROP COLUMN "description"
        `);
  }
}
