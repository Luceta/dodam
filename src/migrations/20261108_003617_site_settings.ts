import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 검색 등록 설정 Global(site-settings): 구글·네이버 소유 확인 코드. 원장 전용 화면 /admin/search 에서 저장한다.
// 다른 테이블과 같이 RLS 를 켜 Supabase 공개 API(anon·authenticated)로 읽지 못하게 한다(첫 마이그레이션과 같은 이유).
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "site_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"google_verification" varchar,
  	"naver_verification" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  ALTER TABLE "site_settings" ENABLE ROW LEVEL SECURITY;`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "site_settings" CASCADE;`);
}
