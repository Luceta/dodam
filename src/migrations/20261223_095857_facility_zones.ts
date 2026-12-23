import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 내부시설 시설(구역)을 관리자가 추가·삭제·이름 고치기 할 수 있게 구조를 바꾼다(사용자 승인 2026-12-23).
// 전: facility_gallery_items(사진 한 줄마다 zone 고정 enum 5개)
// 후: facility_gallery_zones(시설 이름, 순서) → facility_gallery_zones_photos(그 시설의 사진, 순서)
// up: 기존 5개 구역을 지금 이름·순서 그대로 시설로 만들고(사진 0장 구역도 남긴다) 사진·캡션·줄 id·순서를 그 시설에 옮긴다.
//     옮긴 사진 수가 옛 표와 다르면 멈춘다(마이그레이션은 트랜잭션 안이라 전부 되돌아간다). 그 뒤에 옛 표·enum 을 지운다.
// down: 이름이 옛 구역 이름 5개 중 하나인 시설의 사진을 옛 표로 되돌린다(시설 순서 → 사진 순서로 펼친다).
//     관리자가 새로 만들었거나 이름을 바꾼 시설에 사진이 있으면 옛 표로 나타낼 수 없어 멈춘다(사진이 조용히 사라지지 않게).
//     그런 시설은 먼저 사진을 옛 이름 시설로 옮기거나 이름을 되돌린 뒤 내린다. 사진 0장인 새 시설은 그냥 없어진다.
// 캡션은 필수가 아니다(사용자 승인 2026-12-23: 사진을 먼저 올리고 캡션은 비워도 저장). 그래서 새 표 caption 은 NULL 을 허용하고,
//     down 에서는 옛 표 caption 이 NOT NULL 이라 빈 캡션(NULL)을 '' 로 넣는다.
// 새 표도 다른 표처럼 RLS 를 켜 Supabase 공개 API(anon·authenticated)로 읽지 못하게 막는다(앱은 테이블 소유자 역할이라 영향 없음).
// 옛 구역 키 ↔ 이름 짝은 src/lib/content/data/facility-gallery.ts 와 옛 FacilityGallery select 라벨이다.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "facility_gallery_zones_photos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"photo_id" integer NOT NULL,
  	"caption" varchar
  );

  CREATE TABLE "facility_gallery_zones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL
  );

  ALTER TABLE "facility_gallery_zones_photos" ADD CONSTRAINT "facility_gallery_zones_photos_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "facility_gallery_zones_photos" ADD CONSTRAINT "facility_gallery_zones_photos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."facility_gallery_zones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "facility_gallery_zones" ADD CONSTRAINT "facility_gallery_zones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."facility_gallery"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "facility_gallery_zones_photos_order_idx" ON "facility_gallery_zones_photos" USING btree ("_order");
  CREATE INDEX "facility_gallery_zones_photos_parent_id_idx" ON "facility_gallery_zones_photos" USING btree ("_parent_id");
  CREATE INDEX "facility_gallery_zones_photos_photo_idx" ON "facility_gallery_zones_photos" USING btree ("photo_id");
  CREATE INDEX "facility_gallery_zones_order_idx" ON "facility_gallery_zones" USING btree ("_order");
  CREATE INDEX "facility_gallery_zones_parent_id_idx" ON "facility_gallery_zones" USING btree ("_parent_id");
  ALTER TABLE "facility_gallery_zones" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "facility_gallery_zones_photos" ENABLE ROW LEVEL SECURITY;

  -- 저장된 내부시설(Global 한 줄)마다 옛 구역 5개를 지금 순서·이름 그대로 시설로 만든다.
  -- 줄 id 는 Payload 처럼 24자 16진수 문자열이다(같은 표 안에서만 겹치지 않으면 된다)
  INSERT INTO "facility_gallery_zones" ("_order", "_parent_id", "id", "name")
  SELECT z.ord, g.id,
    substr(md5(random()::text || clock_timestamp()::text || g.id::text || '-' || z.ord::text), 1, 24),
    z.name
  FROM "facility_gallery" g
  CROSS JOIN (VALUES
    (1, '접수·대기실'),
    (2, '진료실'),
    (3, '검사실'),
    (4, '치료실'),
    (5, '상담실')
  ) AS z(ord, name);

  -- 사진은 줄 id·사진·캡션·순서(_order)를 그대로 두고 부모만 해당 시설로 바꾼다.
  -- 옛 _order 는 전체 목록 순서라 시설 안에서도 앞뒤가 그대로다
  INSERT INTO "facility_gallery_zones_photos" ("_order", "_parent_id", "id", "photo_id", "caption")
  SELECT i."_order", z.id, i.id, i.photo_id, i.caption
  FROM "facility_gallery_items" i
  JOIN (VALUES
    ('reception', '접수·대기실'),
    ('clinicRoom', '진료실'),
    ('testingRoom', '검사실'),
    ('therapyRoom', '치료실'),
    ('counselingRoom', '상담실')
  ) AS m(zone, name) ON m.zone = i.zone::text
  JOIN "facility_gallery_zones" z ON z."_parent_id" = i."_parent_id" AND z.name = m.name;

  DO $$
  BEGIN
    IF (SELECT count(*) FROM "facility_gallery_items")
      <> (SELECT count(*) FROM "facility_gallery_zones_photos") THEN
      RAISE EXCEPTION '내부시설 사진을 모두 옮기지 못했습니다. 옛 표를 지우지 않고 멈춥니다.';
    END IF;
  END $$;

  DROP TABLE "facility_gallery_items" CASCADE;
  DROP TYPE "public"."enum_facility_gallery_items_zone";`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DO $$
  BEGIN
    IF EXISTS (
      SELECT 1
      FROM "facility_gallery_zones_photos" p
      JOIN "facility_gallery_zones" z ON z.id = p."_parent_id"
      WHERE z.name NOT IN ('접수·대기실', '진료실', '검사실', '치료실', '상담실')
    ) THEN
      RAISE EXCEPTION '옛 구역 이름이 아닌 시설에 사진이 있어 되돌릴 수 없습니다. 사진을 옛 이름 시설로 옮기거나 이름을 되돌린 뒤 다시 시도해 주세요.';
    END IF;
  END $$;

  CREATE TYPE "public"."enum_facility_gallery_items_zone" AS ENUM('reception', 'clinicRoom', 'testingRoom', 'therapyRoom', 'counselingRoom');
  CREATE TABLE "facility_gallery_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"photo_id" integer NOT NULL,
  	"caption" varchar NOT NULL,
  	"zone" "enum_facility_gallery_items_zone" NOT NULL
  );

  -- 시설 순서 → 시설 안 사진 순서로 펼쳐 옛 목록 순서(_order 1부터)를 만든다
  INSERT INTO "facility_gallery_items" ("_order", "_parent_id", "id", "photo_id", "caption", "zone")
  SELECT
    row_number() OVER (PARTITION BY z."_parent_id" ORDER BY z."_order", p."_order")::integer,
    z."_parent_id", p.id, p.photo_id, COALESCE(p.caption, ''),
    m.zone::"enum_facility_gallery_items_zone"
  FROM "facility_gallery_zones_photos" p
  JOIN "facility_gallery_zones" z ON z.id = p."_parent_id"
  JOIN (VALUES
    ('reception', '접수·대기실'),
    ('clinicRoom', '진료실'),
    ('testingRoom', '검사실'),
    ('therapyRoom', '치료실'),
    ('counselingRoom', '상담실')
  ) AS m(zone, name) ON m.name = z.name;

  DROP TABLE "facility_gallery_zones_photos" CASCADE;
  DROP TABLE "facility_gallery_zones" CASCADE;
  ALTER TABLE "facility_gallery_items" ADD CONSTRAINT "facility_gallery_items_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "facility_gallery_items" ADD CONSTRAINT "facility_gallery_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."facility_gallery"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "facility_gallery_items_order_idx" ON "facility_gallery_items" USING btree ("_order");
  CREATE INDEX "facility_gallery_items_parent_id_idx" ON "facility_gallery_items" USING btree ("_parent_id");
  CREATE INDEX "facility_gallery_items_photo_idx" ON "facility_gallery_items" USING btree ("photo_id");
  ALTER TABLE "facility_gallery_items" ENABLE ROW LEVEL SECURITY;`);
}
