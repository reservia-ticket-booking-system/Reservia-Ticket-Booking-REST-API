import { MigrationInterface, QueryRunner } from 'typeorm';

export class OnlinePayments1798288549656 implements MigrationInterface {
  name = 'OnlinePayments1798288549656';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "online_payments" (
                "id" SERIAL NOT NULL,
                "transaction_id" character varying(30) NOT NULL,
                "amount" numeric(10, 2) NOT NULL,
                "next_check_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "booking_id" integer NOT NULL,
                CONSTRAINT "CHK_0c53e19b080c4592867438e27e" CHECK ("amount" > 0),
                CONSTRAINT "PK_020f987935fcdfc47542dee7aab" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_online_payments_transaction_id" ON "online_payments" ("transaction_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_online_payments_next_check_at" ON "online_payments" ("next_check_at")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_online_payments_booking_id" ON "online_payments" ("booking_id")
        `);
    await queryRunner.query(`
            ALTER TABLE "online_payments"
            ADD CONSTRAINT "FK_72f5be9ad7b8119f8dfb5573da0" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "online_payments" DROP CONSTRAINT "FK_72f5be9ad7b8119f8dfb5573da0"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_online_payments_booking_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_online_payments_next_check_at"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."uq_online_payments_transaction_id"
        `);
    await queryRunner.query(`
            DROP TABLE "online_payments"
        `);
  }
}
