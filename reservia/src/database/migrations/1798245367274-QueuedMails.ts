import { MigrationInterface, QueryRunner } from 'typeorm';

export class QueuedMails1798245367274 implements MigrationInterface {
  name = 'QueuedMails1798245367274';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "queued_mails" (
                "id" SERIAL NOT NULL,
                "to_address" character varying(320) NOT NULL,
                "subject" character varying(300) NOT NULL,
                "text" text NOT NULL,
                "html" text NOT NULL,
                "attempts" integer NOT NULL DEFAULT '0',
                "next_try_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_78e9ee27db0e2cad33b35ff1769" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_queued_mails_next_try_at" ON "queued_mails" ("next_try_at")
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            DROP INDEX "public"."idx_queued_mails_next_try_at"
        `);
    await queryRunner.query(`
            DROP TABLE "queued_mails"
        `);
  }
}
