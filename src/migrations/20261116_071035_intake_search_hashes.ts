import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 초진 접수 글의 전화번호 뒷자리·생년월일 찾기(사용자 요청 2026-11-16): 해시 칸 2개와 색인.
// 이 칸이 생기기 전 글은 비어 있고, 관리자 목록에서 뒷자리·생년월일로 처음 찾을 때 채운다(src/lib/intake/admin.ts).

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "intake_requests" ADD COLUMN "phone_last4_hash" varchar;
  ALTER TABLE "intake_requests" ADD COLUMN "birth_date_hash" varchar;
  CREATE INDEX "intake_requests_phone_last4_hash_idx" ON "intake_requests" USING btree ("phone_last4_hash");
  CREATE INDEX "intake_requests_birth_date_hash_idx" ON "intake_requests" USING btree ("birth_date_hash");`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "intake_requests_phone_last4_hash_idx";
  DROP INDEX "intake_requests_birth_date_hash_idx";
  ALTER TABLE "intake_requests" DROP COLUMN "phone_last4_hash";
  ALTER TABLE "intake_requests" DROP COLUMN "birth_date_hash";`);
}
