import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddQueryIndexes1797455066874 implements MigrationInterface {
  name = 'AddQueryIndexes1797455066874';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE INDEX "idx_locations_created_by" ON "locations" ("created_by")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_resources_type" ON "resources" ("type")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_resources_starts_at" ON "resources" ("starts_at")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_resources_location_id" ON "resources" ("location_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_resources_organizer_id" ON "resources" ("organizer_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_users_role" ON "users" ("role")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_audit_logs_created_at" ON "audit_logs" ("created_at")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_audit_logs_user_id" ON "audit_logs" ("user_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_audit_logs_entity" ON "audit_logs" ("entity_name", "entity_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_seat_holds_status_expires_at" ON "seat_holds" ("status", "expires_at")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_seat_holds_booking_id" ON "seat_holds" ("booking_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_bookings_status" ON "bookings" ("status")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_bookings_resource_id" ON "bookings" ("resource_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_bookings_user_id" ON "bookings" ("user_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_payments_booking_status" ON "payments" ("booking_id", "status")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_seats_resource_status" ON "seats" ("resource_id", "status")
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_tickets_booking_id" ON "tickets" ("booking_id")
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            DROP INDEX "public"."idx_tickets_booking_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_seats_resource_status"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_payments_booking_status"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_bookings_user_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_bookings_resource_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_bookings_status"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_seat_holds_booking_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_seat_holds_status_expires_at"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_audit_logs_entity"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_audit_logs_user_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_audit_logs_created_at"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_users_role"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_resources_organizer_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_resources_location_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_resources_starts_at"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_resources_type"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_locations_created_by"
        `);
  }
}
