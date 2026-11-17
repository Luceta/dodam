import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 병원 답변(사용자 결정 2026-11-14: 직원이 접수 글에 답하면 답변완료, 지우면 답변대기).
// intake_requests 에 빈 값을 허용하는 칸 네 개(암호화한 답변 본문, 답변 일시, 답변한 계정, 그 이름)를 더한다.
// 답변한 계정을 지우면 연결만 비고(ON DELETE SET NULL) 이름은 남는다. 있던 접수 글 값은 건드리지 않는다.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "intake_requests" ADD COLUMN "reply_body" varchar;
  ALTER TABLE "intake_requests" ADD COLUMN "replied_at" timestamp(3) with time zone;
  ALTER TABLE "intake_requests" ADD COLUMN "replied_by_id" integer;
  ALTER TABLE "intake_requests" ADD COLUMN "replied_by_name" varchar;
  ALTER TABLE "intake_requests" ADD CONSTRAINT "intake_requests_replied_by_id_users_id_fk" FOREIGN KEY ("replied_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "intake_requests_replied_by_idx" ON "intake_requests" USING btree ("replied_by_id");`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "intake_requests" DROP CONSTRAINT "intake_requests_replied_by_id_users_id_fk";

  DROP INDEX "intake_requests_replied_by_idx";
  ALTER TABLE "intake_requests" DROP COLUMN "reply_body";
  ALTER TABLE "intake_requests" DROP COLUMN "replied_at";
  ALTER TABLE "intake_requests" DROP COLUMN "replied_by_id";
  ALTER TABLE "intake_requests" DROP COLUMN "replied_by_name";`);
}
