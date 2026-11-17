import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 다음 초진 접수 일시·마감 안내문(Task 032, 사용자 결정 2026-11-14: 2개월마다 바뀌어 직원이 관리자 초진접수 화면에서 고친다).
// intake-settings 에 빈 값을 허용하는 칸 두 개만 더한다. 있던 값(isOpen)은 건드리지 않는다.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "intake_settings" ADD COLUMN "next_open_at" timestamp(3) with time zone;
  ALTER TABLE "intake_settings" ADD COLUMN "closed_notice" varchar;`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "intake_settings" DROP COLUMN "next_open_at";
  ALTER TABLE "intake_settings" DROP COLUMN "closed_notice";`);
}
