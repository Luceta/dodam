import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 사진 저장소 Vercel Blob 플러그인이 쓰는 칸(Task 023-2). 저장 폴더(prefix)와 파일마다의 저장 키(_objectKey)다.
// 토큰이 없어도 alwaysInsertFields 로 같은 칸을 만들어 로컬·운영 스키마를 같게 둔다(src/payload.config.ts).
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" ADD COLUMN "prefix" varchar DEFAULT '';
  ALTER TABLE "media" ADD COLUMN "_objectkey" varchar;`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" DROP COLUMN "prefix";
  ALTER TABLE "media" DROP COLUMN "_objectkey";`);
}
