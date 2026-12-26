import { MigrationInterface, QueryRunner } from 'typeorm';

export class PasswordResetAndStats1798133555259 implements MigrationInterface {
  name = 'PasswordResetAndStats1798133555259';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "password_resets" (
                "id" SERIAL NOT NULL,
                "token_hash" character varying(64) NOT NULL,
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "used_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" integer NOT NULL,
                CONSTRAINT "UQ_323290a9239ad3d397ad78018ec" UNIQUE ("token_hash"),
                CONSTRAINT "PK_4816377aa98211c1de34469e742" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_password_resets_user_id" ON "password_resets" ("user_id")
        `);
    await queryRunner.query(`
            ALTER TABLE "users"
            ADD "password_changed_at" TIMESTAMP WITH TIME ZONE
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_payments_status_paid_at" ON "payments" ("status", "paid_at")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_tickets_created_at" ON "tickets" ("created_at")
        `);
    await queryRunner.query(`
            ALTER TABLE "password_resets"
            ADD CONSTRAINT "FK_f7a4c3bc48f24df007936d217be" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "password_resets" DROP CONSTRAINT "FK_f7a4c3bc48f24df007936d217be"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_tickets_created_at"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_payments_status_paid_at"
        `);
    await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "password_changed_at"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_password_resets_user_id"
        `);
    await queryRunner.query(`
            DROP TABLE "password_resets"
        `);
  }
}
