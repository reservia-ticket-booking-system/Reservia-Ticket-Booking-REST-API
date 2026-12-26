import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizerRequestsByEmail1798329600000 implements MigrationInterface {
  name = 'OrganizerRequestsByEmail1798329600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "organizer_requests"
            ADD "email" character varying(150),
                ADD "code_hash" character varying(64),
                ADD "code_sent_at" TIMESTAMP WITH TIME ZONE,
                ADD "wrong_codes" integer NOT NULL DEFAULT '0'
        `);
    await queryRunner.query(`
            UPDATE "organizer_requests"
            SET "email" = "users"."email"
            FROM "users"
            WHERE "users"."id" = "organizer_requests"."user_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "organizer_requests"
            ALTER COLUMN "email" SET NOT NULL,
                ALTER COLUMN "status" SET DEFAULT 'unconfirmed'
        `);
    await queryRunner.query(`
            ALTER TABLE "organizer_requests" DROP CONSTRAINT "FK_e95dc159d318b156dbc02a009a2"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."uq_pending_organizer_request_per_user"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_organizer_requests_user_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "organizer_requests" DROP COLUMN "user_id",
                DROP COLUMN "event_type"
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_open_organizer_request_per_email" ON "organizer_requests" ("email")
            WHERE "decided_at" IS NULL
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            DROP INDEX "public"."uq_open_organizer_request_per_email"
        `);
    await queryRunner.query(`
            DELETE FROM "organizer_requests"
        `);
    await queryRunner.query(`
            ALTER TABLE "organizer_requests"
            ADD "event_type" character varying(20) NOT NULL,
                ADD "user_id" integer NOT NULL
        `);
    await queryRunner.query(`
            ALTER TABLE "organizer_requests"
            ALTER COLUMN "status" SET DEFAULT 'pending'
        `);
    await queryRunner.query(`
            ALTER TABLE "organizer_requests" DROP COLUMN "wrong_codes",
                DROP COLUMN "code_sent_at",
                DROP COLUMN "code_hash",
                DROP COLUMN "email"
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_organizer_requests_user_id" ON "organizer_requests" ("user_id")
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_pending_organizer_request_per_user" ON "organizer_requests" ("user_id")
            WHERE "status" = 'pending'
        `);
    await queryRunner.query(`
            ALTER TABLE "organizer_requests"
            ADD CONSTRAINT "FK_e95dc159d318b156dbc02a009a2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }
}
