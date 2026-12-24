import { MigrationInterface, QueryRunner } from 'typeorm';

export class EmailGoogleBkash1798135307017 implements MigrationInterface {
  name = 'EmailGoogleBkash1798135307017';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "email_verifications" (
                "id" SERIAL NOT NULL,
                "code_hash" character varying(64) NOT NULL,
                "wrong_attempts" integer NOT NULL DEFAULT '0',
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" integer NOT NULL,
                CONSTRAINT "REL_c4f1838323ae1dff5aa0014891" UNIQUE ("user_id"),
                CONSTRAINT "PK_c1ea2921e767f83cd44c0af203f" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            ALTER TABLE "users"
            ADD "google_id" character varying(64)
        `);
    await queryRunner.query(`
            ALTER TABLE "users"
            ADD CONSTRAINT "UQ_0bd5012aeb82628e07f6a1be53b" UNIQUE ("google_id")
        `);
    await queryRunner.query(`
            ALTER TABLE "users"
            ADD "email_verified_at" TIMESTAMP WITH TIME ZONE
        `);
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD "sender_number" character varying(20)
        `);
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD "note" character varying(200)
        `);
    await queryRunner.query(`
            ALTER TABLE "users"
            ALTER COLUMN "password_hash" DROP NOT NULL
        `);
    await queryRunner.query(`
            ALTER TABLE "payments" DROP CONSTRAINT "UQ_3c324ca49dabde7ffc0ef64675d"
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_payments_transaction_id" ON "payments" ("transaction_id")
            WHERE "status" <> 'rejected'
        `);
    await queryRunner.query(`
            ALTER TABLE "email_verifications"
            ADD CONSTRAINT "FK_c4f1838323ae1dff5aa00148915" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            UPDATE "users" SET "email_verified_at" = "created_at"
        `);
    await queryRunner.query(`
            UPDATE "users" u SET "email" = lower(u."email")
            WHERE u."email" <> lower(u."email")
                AND NOT EXISTS (
                    SELECT 1 FROM "users" o
                    WHERE o."id" <> u."id" AND lower(o."email") = lower(u."email")
                )
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "email_verifications" DROP CONSTRAINT "FK_c4f1838323ae1dff5aa00148915"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."uq_payments_transaction_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD CONSTRAINT "UQ_3c324ca49dabde7ffc0ef64675d" UNIQUE ("transaction_id")
        `);
    await queryRunner.query(`
            ALTER TABLE "users"
            ALTER COLUMN "password_hash"
            SET NOT NULL
        `);
    await queryRunner.query(`
            ALTER TABLE "payments" DROP COLUMN "note"
        `);
    await queryRunner.query(`
            ALTER TABLE "payments" DROP COLUMN "sender_number"
        `);
    await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "email_verified_at"
        `);
    await queryRunner.query(`
            ALTER TABLE "users" DROP CONSTRAINT "UQ_0bd5012aeb82628e07f6a1be53b"
        `);
    await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "google_id"
        `);
    await queryRunner.query(`
            DROP TABLE "email_verifications"
        `);
  }
}
