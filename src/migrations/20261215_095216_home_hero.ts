import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 홈 첫 화면 Global(home-hero): 제목·설명 표. 칸이 비어 있으면 공개 화면이 코드 기본 문구를 쓰므로 시드는 필요 없다.
// 다른 표처럼 RLS 를 켜 Supabase 공개 API(anon·authenticated)로 읽지 못하게 막는다(앱은 테이블 소유자 역할이라 영향 없음).
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "home_hero" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  ALTER TABLE "home_hero" ENABLE ROW LEVEL SECURITY;
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "home_hero" CASCADE;`);
}
