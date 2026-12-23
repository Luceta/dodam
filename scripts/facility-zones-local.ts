// 로컬 DB 의 내부시설 사진을 새 시설 구조(facility_gallery_zones → facility_gallery_zones_photos)로 옮기는 일회용 스크립트(2026-12-23).
// 왜 필요한가: 로컬은 개발 서버가 스키마를 push 로 맞춘다. push 는 표 구조만 바꾸고 데이터를 옮기지 않아서,
// 옛 표(facility_gallery_items)를 지우면 로컬 내부시설 사진 목록이 비어 버린다(사진 media 자체는 남는다).
// 그래서 push 가 옛 표를 지우기 전에 운영과 같은 마이그레이션 up(src/migrations/20261223_095857_facility_zones.ts)을 로컬에 한 번 돌린다.
// 순서:
//   1) 개발 서버를 끈다. 이미 켜져 있었다면 push 가 "created or renamed?"·"DATA LOSS WARNING" 을 묻는다. 받아들이지 말고 Ctrl+C 로 끈다
//   2) PAYLOAD_MIGRATING=true pnpm payload run scripts/facility-zones-local.ts
//      (PAYLOAD_MIGRATING=true 여야 이 스크립트가 Payload 를 켤 때 push 가 먼저 돌지 않는다)
//   3) 개발 서버를 다시 켠다. 표가 이미 새 구조라 push 가 바꿀 것이 없다
// 안전장치: 접속 DB 가 이 컴퓨터(localhost)가 아니면 아무것도 하지 않는다(운영 DB 는 pnpm payload migrate 로만 바꾼다).
// 마이그레이션으로 관리하는 DB(이전 마이그레이션 기록이 있는 DB)도 건드리지 않고 pnpm payload migrate 를 안내한다.
// 옮기기는 트랜잭션 하나라 중간에 실패하면 모두 되돌아간다. 이미 옮겼으면 상태만 보여 준다.
import { sql, type PostgresAdapter } from "@payloadcms/db-postgres";
import config from "@payload-config";
import { getPayload } from "payload";

import { up } from "../src/migrations/20261223_095857_facility_zones";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
// 이 마이그레이션 바로 앞의 마이그레이션. 기록이 있으면 마이그레이션으로 관리하는 DB 다
const PREVIOUS_MIGRATION = "20261222_150043_room_intake_closed";

if (process.env.PAYLOAD_MIGRATING !== "true") {
  console.error(
    "PAYLOAD_MIGRATING=true 로 실행해 주세요. 그래야 Payload 를 켤 때 push 가 옛 표를 먼저 지우지 않습니다.",
  );
  process.exit(1);
}

const payload = await getPayload({ config });
const adapter = payload.db as unknown as PostgresAdapter & {
  poolOptions?: { connectionString?: string };
};

// 접속 대상은 호스트 이름만 알린다(계정·비밀번호는 출력하지 않는다)
let host = "";
try {
  host = new URL(adapter.poolOptions?.connectionString ?? "").hostname;
} catch {
  host = "";
}
console.log(`접속 DB 호스트: ${host || "(알 수 없음)"}`);
if (!LOCAL_HOSTS.has(host)) {
  console.error(
    "로컬 DB 가 아니라서 아무것도 하지 않습니다. 운영 DB 는 pnpm payload migrate 로 옮깁니다.",
  );
  process.exit(1);
}

const db = adapter.drizzle;

async function tableExists(table: string): Promise<boolean> {
  const result = await db.execute(
    sql`SELECT to_regclass(${`public.${table}`}) IS NOT NULL AS "exists"`,
  );
  return Boolean((result.rows[0] as { exists?: boolean } | undefined)?.exists);
}

async function countOf(table: string): Promise<number> {
  const result = await db.execute(
    sql`SELECT count(*)::int AS "count" FROM ${sql.identifier(table)}`,
  );
  return (result.rows[0] as { count: number }).count;
}

const migrated = await db.execute(
  sql`SELECT 1 FROM "payload_migrations" WHERE "name" = ${PREVIOUS_MIGRATION} AND "batch" > 0`,
);
if (migrated.rows.length > 0) {
  console.error(
    "이 DB 는 마이그레이션으로 관리합니다. 개발 서버를 끈 뒤 pnpm payload migrate 로 옮겨 주세요.",
  );
  process.exit(1);
}

const hasOld = await tableExists("facility_gallery_items");
const hasNew = await tableExists("facility_gallery_zones");

if (hasOld && !hasNew) {
  const before = await countOf("facility_gallery_items");
  await db.transaction(async (tx) => {
    // 마이그레이션 up 은 db.execute 만 쓴다
    await up({ db: tx, payload, req: {} } as unknown as Parameters<
      typeof up
    >[0]);
  });
  const zones = await countOf("facility_gallery_zones");
  const photos = await countOf("facility_gallery_zones_photos");
  console.log(
    `옮겼습니다: 옛 사진 ${before}장 → 시설 ${zones}곳, 사진 ${photos}장. 이제 개발 서버를 켜면 됩니다.`,
  );
} else if (hasNew && !hasOld) {
  const zones = await countOf("facility_gallery_zones");
  const photos = await countOf("facility_gallery_zones_photos");
  console.log(
    `이미 새 구조입니다: 시설 ${zones}곳, 사진 ${photos}장. 바꾸지 않았습니다.`,
  );
  if (zones === 0)
    console.log(
      "시설이 0곳입니다. push 가 옛 표를 먼저 지웠다면 옛 사진 목록은 DB 에서 되살릴 수 없습니다(사진 media 는 남아 있어 관리 화면에서 다시 넣을 수 있습니다).",
    );
} else {
  console.log(
    `옛 표 ${hasOld ? "있음" : "없음"}, 새 표 ${hasNew ? "있음" : "없음"}: 예상한 상태가 아니라 바꾸지 않았습니다.`,
  );
}

process.exit(0);
