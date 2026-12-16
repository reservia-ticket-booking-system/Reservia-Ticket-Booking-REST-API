import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1797455050703 implements MigrationInterface {
  name = 'InitialSchema1797455050703';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "locations" (
                "id" SERIAL NOT NULL,
                "name" character varying(150) NOT NULL,
                "city" character varying(100) NOT NULL,
                "address" text NOT NULL,
                "latitude" numeric(10, 6),
                "longitude" numeric(10, 6),
                "is_active" boolean NOT NULL DEFAULT true,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "created_by" integer NOT NULL,
                CONSTRAINT "UQ_f390005576a8b7197deca715885" UNIQUE ("name", "address"),
                CONSTRAINT "PK_7cc1c9e3853b94816c094825e74" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "resources" (
                "id" SERIAL NOT NULL,
                "name" character varying(150) NOT NULL,
                "type" character varying(30) NOT NULL,
                "starts_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "ends_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "seats_per_row" integer NOT NULL DEFAULT '10',
                "capacity" integer NOT NULL,
                "price_per_ticket" numeric(10, 2) NOT NULL,
                "is_available" boolean NOT NULL DEFAULT true,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "organizer_id" integer NOT NULL,
                "location_id" integer NOT NULL,
                CONSTRAINT "CHK_19af1b0af22e1b0bc1e2e4899a" CHECK ("price_per_ticket" >= 0),
                CONSTRAINT "CHK_c5db4e03c80fa9166cb10ce30e" CHECK ("seats_per_row" > 0),
                CONSTRAINT "CHK_a5c041041023271ca7da26d7f7" CHECK ("capacity" > 0),
                CONSTRAINT "CHK_047d43737e663fbce02b1b9b23" CHECK ("ends_at" > "starts_at"),
                CONSTRAINT "PK_632484ab9dff41bba94f9b7c85e" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "users" (
                "id" SERIAL NOT NULL,
                "name" character varying(100) NOT NULL,
                "email" character varying(150) NOT NULL,
                "password_hash" character varying(255) NOT NULL,
                "phone_number" character varying(20),
                "role" character varying(20) NOT NULL DEFAULT 'customer',
                "is_active" boolean NOT NULL DEFAULT true,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "audit_logs" (
                "id" SERIAL NOT NULL,
                "action" character varying(20) NOT NULL,
                "entity_name" character varying(50) NOT NULL,
                "entity_id" character varying(50) NOT NULL,
                "old_values" jsonb,
                "new_values" jsonb,
                "ip_address" character varying(45),
                "request_id" character varying(64),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" integer,
                CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "bookings" (
                "id" SERIAL NOT NULL,
                "total_amount" numeric(10, 2) NOT NULL,
                "status" character varying(20) NOT NULL DEFAULT 'pending',
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" integer NOT NULL,
                "resource_id" integer NOT NULL,
                CONSTRAINT "CHK_28dcf63a0501c6bf9237389125" CHECK ("total_amount" >= 0),
                CONSTRAINT "PK_bee6805982cc1e248e94ce94957" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "seat_holds" (
                "id" SERIAL NOT NULL,
                "booking_id" integer,
                "status" character varying(20) NOT NULL DEFAULT 'active',
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "user_id" integer NOT NULL,
                "seat_id" integer NOT NULL,
                CONSTRAINT "PK_5b8bce6f92f229102b485b05f51" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_seat_holds_user_status" ON "seat_holds" ("user_id", "status")
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_active_hold_per_seat" ON "seat_holds" ("seat_id")
            WHERE "status" = 'active'
        `);
    await queryRunner.query(`
            CREATE TABLE "payments" (
                "id" SERIAL NOT NULL,
                "amount" numeric(10, 2) NOT NULL,
                "payment_method" character varying(20) NOT NULL,
                "transaction_id" character varying(100),
                "status" character varying(20) NOT NULL,
                "paid_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "booking_id" integer NOT NULL,
                CONSTRAINT "UQ_3c324ca49dabde7ffc0ef64675d" UNIQUE ("transaction_id"),
                CONSTRAINT "CHK_17bd8ef2f9e614df00ab8bc95f" CHECK ("amount" >= 0),
                CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "seats" (
                "id" SERIAL NOT NULL,
                "seat_number" character varying(10) NOT NULL,
                "row_letter" character varying(3) NOT NULL,
                "column_number" integer NOT NULL,
                "status" character varying(20) NOT NULL DEFAULT 'available',
                "is_accessible" boolean NOT NULL DEFAULT false,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "resource_id" integer NOT NULL,
                CONSTRAINT "UQ_4c3b02b7fd48dcf67e667d55105" UNIQUE ("resource_id", "seat_number"),
                CONSTRAINT "CHK_23b0572c0c3c742a4e2c54d20d" CHECK ("column_number" > 0),
                CONSTRAINT "PK_3fbc74bb4638600c506dcb777a7" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "tickets" (
                "id" SERIAL NOT NULL,
                "ticket_number" character varying(30) NOT NULL,
                "price" numeric(10, 2) NOT NULL,
                "status" character varying(20) NOT NULL DEFAULT 'issued',
                "used_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "booking_id" integer NOT NULL,
                "seat_id" integer NOT NULL,
                CONSTRAINT "UQ_8d7b9a157280caf57aa0282e72c" UNIQUE ("ticket_number"),
                CONSTRAINT "CHK_e469f16eeec65f6ee00884f703" CHECK ("price" >= 0),
                CONSTRAINT "PK_343bc942ae261cf7a1377f48fd0" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_valid_ticket_per_seat" ON "tickets" ("seat_id")
            WHERE "status" IN ('issued', 'used')
        `);
    await queryRunner.query(`
            ALTER TABLE "locations"
            ADD CONSTRAINT "FK_190a7ee60db34ef946627cbbe9f" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "resources"
            ADD CONSTRAINT "FK_e3264ca5c700b50f8ba44758e4f" FOREIGN KEY ("organizer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "resources"
            ADD CONSTRAINT "FK_df29bf58969b918e4a7614bc397" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "audit_logs"
            ADD CONSTRAINT "FK_bd2726fd31b35443f2245b93ba0" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD CONSTRAINT "FK_64cd97487c5c42806458ab5520c" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD CONSTRAINT "FK_1bc7084747feb2722dacc3d70f1" FOREIGN KEY ("resource_id") REFERENCES "resources"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "seat_holds"
            ADD CONSTRAINT "FK_806831e40343dfbb8a799f22e1f" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "seat_holds"
            ADD CONSTRAINT "FK_a9533c542c9f5f3a865c653add4" FOREIGN KEY ("seat_id") REFERENCES "seats"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "seat_holds"
            ADD CONSTRAINT "FK_a979308a8919b467386e22f68b8" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD CONSTRAINT "FK_e86edf76dc2424f123b9023a2b2" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "seats"
            ADD CONSTRAINT "FK_debe933e6f667e8246c42c37c6b" FOREIGN KEY ("resource_id") REFERENCES "resources"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "tickets"
            ADD CONSTRAINT "FK_cc20985f14524969dddd128efd5" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "tickets"
            ADD CONSTRAINT "FK_ec055dae7b2350f2acf72fcc63c" FOREIGN KEY ("seat_id") REFERENCES "seats"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "tickets" DROP CONSTRAINT "FK_ec055dae7b2350f2acf72fcc63c"
        `);
    await queryRunner.query(`
            ALTER TABLE "tickets" DROP CONSTRAINT "FK_cc20985f14524969dddd128efd5"
        `);
    await queryRunner.query(`
            ALTER TABLE "seats" DROP CONSTRAINT "FK_debe933e6f667e8246c42c37c6b"
        `);
    await queryRunner.query(`
            ALTER TABLE "payments" DROP CONSTRAINT "FK_e86edf76dc2424f123b9023a2b2"
        `);
    await queryRunner.query(`
            ALTER TABLE "seat_holds" DROP CONSTRAINT "FK_a979308a8919b467386e22f68b8"
        `);
    await queryRunner.query(`
            ALTER TABLE "seat_holds" DROP CONSTRAINT "FK_a9533c542c9f5f3a865c653add4"
        `);
    await queryRunner.query(`
            ALTER TABLE "seat_holds" DROP CONSTRAINT "FK_806831e40343dfbb8a799f22e1f"
        `);
    await queryRunner.query(`
            ALTER TABLE "bookings" DROP CONSTRAINT "FK_1bc7084747feb2722dacc3d70f1"
        `);
    await queryRunner.query(`
            ALTER TABLE "bookings" DROP CONSTRAINT "FK_64cd97487c5c42806458ab5520c"
        `);
    await queryRunner.query(`
            ALTER TABLE "audit_logs" DROP CONSTRAINT "FK_bd2726fd31b35443f2245b93ba0"
        `);
    await queryRunner.query(`
            ALTER TABLE "resources" DROP CONSTRAINT "FK_df29bf58969b918e4a7614bc397"
        `);
    await queryRunner.query(`
            ALTER TABLE "resources" DROP CONSTRAINT "FK_e3264ca5c700b50f8ba44758e4f"
        `);
    await queryRunner.query(`
            ALTER TABLE "locations" DROP CONSTRAINT "FK_190a7ee60db34ef946627cbbe9f"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."uq_valid_ticket_per_seat"
        `);
    await queryRunner.query(`
            DROP TABLE "tickets"
        `);
    await queryRunner.query(`
            DROP TABLE "seats"
        `);
    await queryRunner.query(`
            DROP TABLE "payments"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."uq_active_hold_per_seat"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_seat_holds_user_status"
        `);
    await queryRunner.query(`
            DROP TABLE "seat_holds"
        `);
    await queryRunner.query(`
            DROP TABLE "bookings"
        `);
    await queryRunner.query(`
            DROP TABLE "audit_logs"
        `);
    await queryRunner.query(`
            DROP TABLE "users"
        `);
    await queryRunner.query(`
            DROP TABLE "resources"
        `);
    await queryRunner.query(`
            DROP TABLE "locations"
        `);
  }
}
