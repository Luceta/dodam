import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

// 치료 프로그램 Global(treatment-programs, F009): 프로그램 줄(사진·이름·설명·이런 분께) 표. 적용한 뒤 pnpm seed:content 로 4종을 넣는다.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "treatment_programs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"photo_id" integer NOT NULL,
  	"name" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"target" varchar
  );
  
  CREATE TABLE "treatment_programs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "treatment_programs_items" ADD CONSTRAINT "treatment_programs_items_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "treatment_programs_items" ADD CONSTRAINT "treatment_programs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."treatment_programs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "treatment_programs_items_order_idx" ON "treatment_programs_items" USING btree ("_order");
  CREATE INDEX "treatment_programs_items_parent_id_idx" ON "treatment_programs_items" USING btree ("_parent_id");
  CREATE INDEX "treatment_programs_items_photo_idx" ON "treatment_programs_items" USING btree ("photo_id");`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "treatment_programs_items" CASCADE;
  DROP TABLE "treatment_programs" CASCADE;`);
}
