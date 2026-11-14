import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 감사 로그 2차 칸(PRD 18장 audit-logs): 볼 때의 역할(actor_role)과 행위(action). 둘 다 빈 값을 허용한다(1차 행은 비어 있다).

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_audit_logs_actor_role" AS ENUM('director', 'manager', 'staff');
  CREATE TYPE "public"."enum_audit_logs_action" AS ENUM('raw-view', 'revision-view', 'author-edit', 'export', 'list-view', 'status-change');
  ALTER TABLE "audit_logs" ADD COLUMN "actor_role" "enum_audit_logs_actor_role";
  ALTER TABLE "audit_logs" ADD COLUMN "action" "enum_audit_logs_action";`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "audit_logs" DROP COLUMN "actor_role";
  ALTER TABLE "audit_logs" DROP COLUMN "action";
  DROP TYPE "public"."enum_audit_logs_actor_role";
  DROP TYPE "public"."enum_audit_logs_action";`);
}
