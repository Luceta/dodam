import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 초진 접수 글 지우기(사용자 요청 2026-11-16: 관리자의 글마다·선택·마감 뒤 전체 삭제, 작성자 본인 삭제).
// 감사 로그에 "글 삭제"·"전체 삭제"·"작성자 삭제" 행위와 지운 글 수를 남기고,
// 글을 지우면 예전 열람 기록의 글 연결이 비도록(ON DELETE SET NULL) request_id 를 비울 수 있게 한다.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_audit_logs_action" ADD VALUE 'delete';
  ALTER TYPE "public"."enum_audit_logs_action" ADD VALUE 'bulk-delete';
  ALTER TYPE "public"."enum_audit_logs_action" ADD VALUE 'author-delete';
  ALTER TABLE "audit_logs" ALTER COLUMN "request_id" DROP NOT NULL;
  ALTER TABLE "audit_logs" ADD COLUMN "item_count" numeric;`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "audit_logs" ALTER COLUMN "action" SET DATA TYPE text;
  DROP TYPE "public"."enum_audit_logs_action";
  CREATE TYPE "public"."enum_audit_logs_action" AS ENUM('raw-view', 'revision-view', 'author-edit', 'export', 'list-view', 'status-change');
  ALTER TABLE "audit_logs" ALTER COLUMN "action" SET DATA TYPE "public"."enum_audit_logs_action" USING "action"::"public"."enum_audit_logs_action";
  ALTER TABLE "audit_logs" ALTER COLUMN "request_id" SET NOT NULL;
  ALTER TABLE "audit_logs" DROP COLUMN "item_count";`);
}
