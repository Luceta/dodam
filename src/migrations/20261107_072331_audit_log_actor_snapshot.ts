import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 열람 기록에 볼 때의 이름·이메일을 남기고, 계정을 지워도 기록이 남게 actor 를 비워도 되게 한다(사용자 결정 2026-11-07).
// 이미 있는 기록은 지금 계정의 이름·이메일로 채운다.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "audit_logs" ALTER COLUMN "actor_id" DROP NOT NULL;
  ALTER TABLE "audit_logs" ADD COLUMN "actor_name" varchar;
  ALTER TABLE "audit_logs" ADD COLUMN "actor_email" varchar;
  UPDATE "audit_logs" AS a SET "actor_name" = u."name", "actor_email" = u."email" FROM "users" AS u WHERE a."actor_id" = u."id";`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   -- actor_id 는 NOT NULL 로 되돌리지 않는다. 계정을 지운 뒤의 열람 기록은 actor_id 가 비어 있어 되돌리면 실패한다
  ALTER TABLE "audit_logs" DROP COLUMN "actor_name";
  ALTER TABLE "audit_logs" DROP COLUMN "actor_email";`);
}
