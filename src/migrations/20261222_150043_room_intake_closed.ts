import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 원장별 초진 접수 마감(접수 마감 체크·마감 안내 문구, 사용자 결정 2026-12-22)을 더한다.
// DEFAULT false 로 더해 기존 원장은 모두 "마감 아님"·빈 문구로 시작한다(지금 동작이 바뀌지 않는다).
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "staff_members" ADD COLUMN "intake_closed" boolean DEFAULT false;
  ALTER TABLE "staff_members" ADD COLUMN "intake_closed_notice" varchar;`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "staff_members" DROP COLUMN "intake_closed";
  ALTER TABLE "staff_members" DROP COLUMN "intake_closed_notice";`);
}
