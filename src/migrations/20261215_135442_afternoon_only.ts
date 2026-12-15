import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 원장 진료 요일에 "오후만"(afternoonOnly)을 더한다(사용자 요청 2026-12-15). 기존 값은 바뀌지 않는다.
// 되돌릴 때는 enum 을 다시 만들어야 해서, 그 전에 오후만인 요일을 진료(open)로 바꾼다.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_staff_members_weekly_schedule_status" ADD VALUE 'afternoonOnly' BEFORE 'closed';`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "staff_members_weekly_schedule" ALTER COLUMN "status" SET DATA TYPE text;
  UPDATE "staff_members_weekly_schedule" SET "status" = 'open' WHERE "status" = 'afternoonOnly';
  DROP TYPE "public"."enum_staff_members_weekly_schedule_status";
  CREATE TYPE "public"."enum_staff_members_weekly_schedule_status" AS ENUM('open', 'morningOnly', 'closed');
  ALTER TABLE "staff_members_weekly_schedule" ALTER COLUMN "status" SET DATA TYPE "public"."enum_staff_members_weekly_schedule_status" USING "status"::"public"."enum_staff_members_weekly_schedule_status";`);
}
