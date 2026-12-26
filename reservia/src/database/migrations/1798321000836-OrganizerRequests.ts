import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizerRequests1798321000836 implements MigrationInterface {
  name = 'OrganizerRequests1798321000836';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "organizer_requests" (
                "id" SERIAL NOT NULL,
                "organization_name" character varying(100) NOT NULL,
                "phone_number" character varying(20) NOT NULL,
                "event_type" character varying(20) NOT NULL,
                "description" character varying(1000) NOT NULL,
                "status" character varying(20) NOT NULL DEFAULT 'pending',
                "reject_reason" character varying(200),
                "decided_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" integer NOT NULL,
                "decided_by" integer,
                CONSTRAINT "PK_d1e5329db99c4f7c4be9dd33093" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_pending_organizer_request_per_user" ON "organizer_requests" ("user_id")
            WHERE "status" = 'pending'
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_organizer_requests_status" ON "organizer_requests" ("status")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_organizer_requests_user_id" ON "organizer_requests" ("user_id")
        `);
    await queryRunner.query(`
            ALTER TABLE "organizer_requests"
            ADD CONSTRAINT "FK_e95dc159d318b156dbc02a009a2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "organizer_requests"
            ADD CONSTRAINT "FK_b912d23be7705921c5436f3ec1b" FOREIGN KEY ("decided_by") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "organizer_requests" DROP CONSTRAINT "FK_b912d23be7705921c5436f3ec1b"
        `);
    await queryRunner.query(`
            ALTER TABLE "organizer_requests" DROP CONSTRAINT "FK_e95dc159d318b156dbc02a009a2"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_organizer_requests_user_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_organizer_requests_status"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."uq_pending_organizer_request_per_user"
        `);
    await queryRunner.query(`
            DROP TABLE "organizer_requests"
        `);
  }
}
