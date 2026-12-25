import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventStatus1798238325882 implements MigrationInterface {
  name = 'EventStatus1798238325882';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "resources"
            ADD "postponed_at" TIMESTAMP WITH TIME ZONE
        `);
    await queryRunner.query(`
            ALTER TABLE "resources"
            ADD "cancel_requested_at" TIMESTAMP WITH TIME ZONE
        `);
    await queryRunner.query(`
            ALTER TABLE "resources"
            ADD "cancel_request_reason" character varying(200)
        `);
    await queryRunner.query(`
            ALTER TABLE "resources"
            ADD "cancelled_at" TIMESTAMP WITH TIME ZONE
        `);
    await queryRunner.query(`
            ALTER TABLE "resources"
            ADD "cancel_reason" character varying(200)
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "resources" DROP COLUMN "cancel_reason"
        `);
    await queryRunner.query(`
            ALTER TABLE "resources" DROP COLUMN "cancelled_at"
        `);
    await queryRunner.query(`
            ALTER TABLE "resources" DROP COLUMN "cancel_request_reason"
        `);
    await queryRunner.query(`
            ALTER TABLE "resources" DROP COLUMN "cancel_requested_at"
        `);
    await queryRunner.query(`
            ALTER TABLE "resources" DROP COLUMN "postponed_at"
        `);
  }
}
