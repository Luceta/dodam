import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_staff_members_careers_category" AS ENUM('education', 'career', 'affiliation', 'award');
  CREATE TYPE "public"."enum_staff_members_weekly_schedule_day" AS ENUM('mon', 'tue', 'wed', 'thu', 'fri', 'sat');
  CREATE TYPE "public"."enum_staff_members_weekly_schedule_status" AS ENUM('open', 'morningOnly', 'closed');
  CREATE TYPE "public"."enum_staff_members_counseling_days" AS ENUM('mon', 'tue', 'wed', 'thu', 'fri', 'sat');
  CREATE TYPE "public"."enum_staff_members_kind" AS ENUM('doctor', 'counselor');
  CREATE TYPE "public"."enum_books_status" AS ENUM('published', 'upcoming');
  CREATE TYPE "public"."enum_notices_category" AS ENUM('general', 'intake');
  CREATE TYPE "public"."enum_notices_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_clinic_hours_weekly_day" AS ENUM('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun');
  CREATE TYPE "public"."enum_facility_gallery_items_zone" AS ENUM('reception', 'clinicRoom', 'testingRoom', 'therapyRoom', 'counselingRoom');
  CREATE TABLE "staff_members_careers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"category" "enum_staff_members_careers_category" NOT NULL,
  	"content" varchar NOT NULL
  );
  
  CREATE TABLE "staff_members_weekly_schedule" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"day" "enum_staff_members_weekly_schedule_day" NOT NULL,
  	"status" "enum_staff_members_weekly_schedule_status" NOT NULL
  );
  
  CREATE TABLE "staff_members_counseling_days" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_staff_members_counseling_days",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "staff_members" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_staff_members_kind" NOT NULL,
  	"name" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"room_number" numeric,
  	"photo_id" integer NOT NULL,
  	"summary" varchar NOT NULL,
  	"offers_testing" boolean DEFAULT false,
  	"order" numeric NOT NULL,
  	"is_visible" boolean DEFAULT true NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "books" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"cover_id" integer,
  	"status" "enum_books_status" NOT NULL,
  	"purchase_url" varchar,
  	"order" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "books_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"staff_members_id" integer
  );
  
  CREATE TABLE "notices" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"body" jsonb,
  	"category" "enum_notices_category" DEFAULT 'intake' NOT NULL,
  	"is_pinned" boolean DEFAULT false NOT NULL,
  	"status" "enum_notices_status" DEFAULT 'draft' NOT NULL,
  	"published_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "banners" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL,
  	"location_label" varchar NOT NULL,
  	"order" numeric NOT NULL,
  	"is_visible" boolean DEFAULT true NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "popups" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"body" jsonb,
  	"link_notice_id" integer,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"ends_at" timestamp(3) with time zone NOT NULL,
  	"is_active" boolean DEFAULT false NOT NULL,
  	"priority" numeric NOT NULL,
  	"allow_hide_today" boolean DEFAULT true NOT NULL,
  	"allow_hide_forever" boolean DEFAULT true NOT NULL,
  	"content_version" numeric DEFAULT 1 NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "faqs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL,
  	"order" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "clinic_hours_weekly" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"day" "enum_clinic_hours_weekly_day" NOT NULL,
  	"is_closed" boolean DEFAULT false NOT NULL,
  	"start" varchar,
  	"end" varchar,
  	"lunch_start" varchar,
  	"lunch_end" varchar
  );
  
  CREATE TABLE "clinic_hours" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "clinic_info_kakao_channels" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "clinic_info_sns_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "clinic_info_map_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "clinic_info" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"phone" varchar NOT NULL,
  	"address" varchar NOT NULL,
  	"map_position_lat" numeric NOT NULL,
  	"map_position_lng" numeric NOT NULL,
  	"transit" varchar NOT NULL,
  	"parking" varchar NOT NULL,
  	"blog_rss_url" varchar NOT NULL,
  	"footer_text" varchar NOT NULL,
  	"representative" varchar,
  	"business_registration_number" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "clinic_info_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "facility_gallery_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"photo_id" integer NOT NULL,
  	"caption" varchar NOT NULL,
  	"zone" "enum_facility_gallery_items_zone" NOT NULL
  );
  
  CREATE TABLE "facility_gallery" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "staff_members_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "books_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "notices_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "banners_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "popups_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "faqs_id" integer;
  ALTER TABLE "staff_members_careers" ADD CONSTRAINT "staff_members_careers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."staff_members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "staff_members_weekly_schedule" ADD CONSTRAINT "staff_members_weekly_schedule_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."staff_members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "staff_members_counseling_days" ADD CONSTRAINT "staff_members_counseling_days_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."staff_members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "staff_members" ADD CONSTRAINT "staff_members_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "books" ADD CONSTRAINT "books_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "books_rels" ADD CONSTRAINT "books_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "books_rels" ADD CONSTRAINT "books_rels_staff_members_fk" FOREIGN KEY ("staff_members_id") REFERENCES "public"."staff_members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "popups" ADD CONSTRAINT "popups_link_notice_id_notices_id_fk" FOREIGN KEY ("link_notice_id") REFERENCES "public"."notices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "clinic_hours_weekly" ADD CONSTRAINT "clinic_hours_weekly_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."clinic_hours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "clinic_info_kakao_channels" ADD CONSTRAINT "clinic_info_kakao_channels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."clinic_info"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "clinic_info_sns_links" ADD CONSTRAINT "clinic_info_sns_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."clinic_info"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "clinic_info_map_links" ADD CONSTRAINT "clinic_info_map_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."clinic_info"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "clinic_info_texts" ADD CONSTRAINT "clinic_info_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."clinic_info"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "facility_gallery_items" ADD CONSTRAINT "facility_gallery_items_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "facility_gallery_items" ADD CONSTRAINT "facility_gallery_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."facility_gallery"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "staff_members_careers_order_idx" ON "staff_members_careers" USING btree ("_order");
  CREATE INDEX "staff_members_careers_parent_id_idx" ON "staff_members_careers" USING btree ("_parent_id");
  CREATE INDEX "staff_members_weekly_schedule_order_idx" ON "staff_members_weekly_schedule" USING btree ("_order");
  CREATE INDEX "staff_members_weekly_schedule_parent_id_idx" ON "staff_members_weekly_schedule" USING btree ("_parent_id");
  CREATE INDEX "staff_members_counseling_days_order_idx" ON "staff_members_counseling_days" USING btree ("order");
  CREATE INDEX "staff_members_counseling_days_parent_idx" ON "staff_members_counseling_days" USING btree ("parent_id");
  CREATE INDEX "staff_members_photo_idx" ON "staff_members" USING btree ("photo_id");
  CREATE INDEX "staff_members_updated_at_idx" ON "staff_members" USING btree ("updated_at");
  CREATE INDEX "staff_members_created_at_idx" ON "staff_members" USING btree ("created_at");
  CREATE INDEX "books_cover_idx" ON "books" USING btree ("cover_id");
  CREATE INDEX "books_updated_at_idx" ON "books" USING btree ("updated_at");
  CREATE INDEX "books_created_at_idx" ON "books" USING btree ("created_at");
  CREATE INDEX "books_rels_order_idx" ON "books_rels" USING btree ("order");
  CREATE INDEX "books_rels_parent_idx" ON "books_rels" USING btree ("parent_id");
  CREATE INDEX "books_rels_path_idx" ON "books_rels" USING btree ("path");
  CREATE INDEX "books_rels_staff_members_id_idx" ON "books_rels" USING btree ("staff_members_id");
  CREATE INDEX "notices_updated_at_idx" ON "notices" USING btree ("updated_at");
  CREATE INDEX "notices_created_at_idx" ON "notices" USING btree ("created_at");
  CREATE INDEX "banners_image_idx" ON "banners" USING btree ("image_id");
  CREATE INDEX "banners_updated_at_idx" ON "banners" USING btree ("updated_at");
  CREATE INDEX "banners_created_at_idx" ON "banners" USING btree ("created_at");
  CREATE INDEX "popups_link_notice_idx" ON "popups" USING btree ("link_notice_id");
  CREATE INDEX "popups_updated_at_idx" ON "popups" USING btree ("updated_at");
  CREATE INDEX "popups_created_at_idx" ON "popups" USING btree ("created_at");
  CREATE INDEX "faqs_updated_at_idx" ON "faqs" USING btree ("updated_at");
  CREATE INDEX "faqs_created_at_idx" ON "faqs" USING btree ("created_at");
  CREATE INDEX "clinic_hours_weekly_order_idx" ON "clinic_hours_weekly" USING btree ("_order");
  CREATE INDEX "clinic_hours_weekly_parent_id_idx" ON "clinic_hours_weekly" USING btree ("_parent_id");
  CREATE INDEX "clinic_info_kakao_channels_order_idx" ON "clinic_info_kakao_channels" USING btree ("_order");
  CREATE INDEX "clinic_info_kakao_channels_parent_id_idx" ON "clinic_info_kakao_channels" USING btree ("_parent_id");
  CREATE INDEX "clinic_info_sns_links_order_idx" ON "clinic_info_sns_links" USING btree ("_order");
  CREATE INDEX "clinic_info_sns_links_parent_id_idx" ON "clinic_info_sns_links" USING btree ("_parent_id");
  CREATE INDEX "clinic_info_map_links_order_idx" ON "clinic_info_map_links" USING btree ("_order");
  CREATE INDEX "clinic_info_map_links_parent_id_idx" ON "clinic_info_map_links" USING btree ("_parent_id");
  CREATE INDEX "clinic_info_texts_order_parent" ON "clinic_info_texts" USING btree ("order","parent_id");
  CREATE INDEX "facility_gallery_items_order_idx" ON "facility_gallery_items" USING btree ("_order");
  CREATE INDEX "facility_gallery_items_parent_id_idx" ON "facility_gallery_items" USING btree ("_parent_id");
  CREATE INDEX "facility_gallery_items_photo_idx" ON "facility_gallery_items" USING btree ("photo_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_staff_members_fk" FOREIGN KEY ("staff_members_id") REFERENCES "public"."staff_members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_books_fk" FOREIGN KEY ("books_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notices_fk" FOREIGN KEY ("notices_id") REFERENCES "public"."notices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_banners_fk" FOREIGN KEY ("banners_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_popups_fk" FOREIGN KEY ("popups_id") REFERENCES "public"."popups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_faqs_fk" FOREIGN KEY ("faqs_id") REFERENCES "public"."faqs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_staff_members_id_idx" ON "payload_locked_documents_rels" USING btree ("staff_members_id");
  CREATE INDEX "payload_locked_documents_rels_books_id_idx" ON "payload_locked_documents_rels" USING btree ("books_id");
  CREATE INDEX "payload_locked_documents_rels_notices_id_idx" ON "payload_locked_documents_rels" USING btree ("notices_id");
  CREATE INDEX "payload_locked_documents_rels_banners_id_idx" ON "payload_locked_documents_rels" USING btree ("banners_id");
  CREATE INDEX "payload_locked_documents_rels_popups_id_idx" ON "payload_locked_documents_rels" USING btree ("popups_id");
  CREATE INDEX "payload_locked_documents_rels_faqs_id_idx" ON "payload_locked_documents_rels" USING btree ("faqs_id");
  -- 첫 마이그레이션과 같이 Supabase 공개 API(anon·authenticated)로 읽지 못하게 막는다. 생성기는 이 줄을 만들지 않아 손으로 더했다
  ALTER TABLE "staff_members_careers" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "staff_members_weekly_schedule" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "staff_members_counseling_days" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "staff_members" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "books" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "books_rels" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "notices" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "banners" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "popups" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "faqs" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_hours_weekly" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_hours" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_info_kakao_channels" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_info_sns_links" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_info_map_links" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_info" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_info_texts" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "facility_gallery_items" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "facility_gallery" ENABLE ROW LEVEL SECURITY;`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "staff_members_careers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "staff_members_weekly_schedule" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "staff_members_counseling_days" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "staff_members" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "books" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "books_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "notices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "banners" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "popups" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "faqs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_hours_weekly" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_hours" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_info_kakao_channels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_info_sns_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_info_map_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_info" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "clinic_info_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "facility_gallery_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "facility_gallery" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "staff_members_careers" CASCADE;
  DROP TABLE "staff_members_weekly_schedule" CASCADE;
  DROP TABLE "staff_members_counseling_days" CASCADE;
  DROP TABLE "staff_members" CASCADE;
  DROP TABLE "books" CASCADE;
  DROP TABLE "books_rels" CASCADE;
  DROP TABLE "notices" CASCADE;
  DROP TABLE "banners" CASCADE;
  DROP TABLE "popups" CASCADE;
  DROP TABLE "faqs" CASCADE;
  DROP TABLE "clinic_hours_weekly" CASCADE;
  DROP TABLE "clinic_hours" CASCADE;
  DROP TABLE "clinic_info_kakao_channels" CASCADE;
  DROP TABLE "clinic_info_sns_links" CASCADE;
  DROP TABLE "clinic_info_map_links" CASCADE;
  DROP TABLE "clinic_info" CASCADE;
  DROP TABLE "clinic_info_texts" CASCADE;
  DROP TABLE "facility_gallery_items" CASCADE;
  DROP TABLE "facility_gallery" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_staff_members_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_books_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_notices_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_banners_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_popups_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_faqs_fk";
  
  DROP INDEX "payload_locked_documents_rels_staff_members_id_idx";
  DROP INDEX "payload_locked_documents_rels_books_id_idx";
  DROP INDEX "payload_locked_documents_rels_notices_id_idx";
  DROP INDEX "payload_locked_documents_rels_banners_id_idx";
  DROP INDEX "payload_locked_documents_rels_popups_id_idx";
  DROP INDEX "payload_locked_documents_rels_faqs_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "staff_members_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "books_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "notices_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "banners_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "popups_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "faqs_id";
  DROP TYPE "public"."enum_staff_members_careers_category";
  DROP TYPE "public"."enum_staff_members_weekly_schedule_day";
  DROP TYPE "public"."enum_staff_members_weekly_schedule_status";
  DROP TYPE "public"."enum_staff_members_counseling_days";
  DROP TYPE "public"."enum_staff_members_kind";
  DROP TYPE "public"."enum_books_status";
  DROP TYPE "public"."enum_notices_category";
  DROP TYPE "public"."enum_notices_status";
  DROP TYPE "public"."enum_clinic_hours_weekly_day";
  DROP TYPE "public"."enum_facility_gallery_items_zone";`);
}
