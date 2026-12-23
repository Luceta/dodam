// 기존 사진을 Supabase Storage bucket 의 화면별 폴더로 옮기는 일회용 스크립트(사용자 요청 2026-11-18).
// 폴더 규칙은 src/lib/media-folder.ts 다. 예: 내부시설 사진 → facilities/<파일 이름>(2026-12-23 전에는 구역 폴더였다).
// 실행: MEDIA_FOLDERS_STEP=<plan|copy|delete> pnpm media:folders (= pnpm payload run scripts/move-media-to-folders.ts)
// 접속 DB 는 DATABASE_URL, 저장소는 S3_* 설정이다(payload.config.ts). 값이 운영이면 운영을 바꾼다.
// 세 단계로 나눠 돌린다. 공개 화면은 사진 주소를 캐시(cacheLife max)에 들고 있으므로 옛 파일은 마지막에 지운다.
//   1) plan  : 아무것도 바꾸지 않고 옮길 목록만 보인다(기본값)
//   2) copy  : 새 폴더로 복사 → 복사본 크기 확인 → DB 의 prefix·url 을 새 위치로 고친다. 옛 파일은 남긴다
//      (이 다음 운영을 다시 배포해 화면이 새 주소를 쓰게 한다)
//   3) delete: 새 위치에 파일이 있는 것만 맨 위(폴더 없음)의 옛 파일을 지운다
// 옮기는 대상은 맨 위에 있는 사진(prefix 비어 있음, 아이디 폴더 없음)뿐이다. 어디에도 쓰이지 않거나 파일이 없는 사진은 건드리지 않고 알린다.
// Payload 의 update 는 prefix 를 바꾸지 못하게 막으므로(payload uploads/sanitizeUploadData) DB 는 SQL 로 고친다.
import { createRequire } from "node:module";

import { sql, type PostgresAdapter } from "@payloadcms/db-postgres";
import config from "@payload-config";
import { getPayload } from "payload";

import { getMediaStorage } from "../src/lib/env";
import { mediaFolders, staffFolder } from "../src/lib/media-folder";
import { mediaFileUrl } from "../src/lib/media-storage";

type Step = "plan" | "copy" | "delete";
type Command = new (input: Record<string, unknown>) => unknown;
type S3Module = {
  S3Client: new (config: Record<string, unknown>) => {
    send(command: unknown): Promise<unknown>;
  };
  HeadObjectCommand: Command;
  CopyObjectCommand: Command;
  DeleteObjectCommand: Command;
};

const step = (process.env.MEDIA_FOLDERS_STEP ?? "plan") as Step;
if (!["plan", "copy", "delete"].includes(step)) {
  console.error(
    `MEDIA_FOLDERS_STEP 는 plan·copy·delete 중 하나입니다: ${step}`,
  );
  process.exit(1);
}

const storage = getMediaStorage();
if (!storage && step !== "plan") {
  console.error(
    "사진 저장소(S3_*) 설정이 없어 옮길 수 없습니다. plan 만 됩니다.",
  );
  process.exit(1);
}

// @aws-sdk/client-s3 는 직접 의존성이 아니라 @payloadcms/storage-s3 가 쓰는 것이다. 일회용 스크립트에 의존성을
// 더하지 않으려고 storage-s3 위치에서 불러온다(같은 버전을 쓴다)
const requireHere = createRequire(import.meta.url);
const s3 = createRequire(requireHere.resolve("@payloadcms/storage-s3"))(
  "@aws-sdk/client-s3",
) as S3Module;
const client = storage
  ? new s3.S3Client({
      endpoint: storage.endpoint,
      region: storage.region,
      forcePathStyle: true,
      credentials: {
        accessKeyId: storage.accessKeyId,
        secretAccessKey: storage.secretAccessKey,
      },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    })
  : undefined;

/** 파일 크기. 없으면 undefined */
async function sizeOf(key: string): Promise<number | undefined> {
  if (!client || !storage) return undefined;
  try {
    const head = (await client.send(
      new s3.HeadObjectCommand({ Bucket: storage.bucket, Key: key }),
    )) as { ContentLength?: number };
    return head.ContentLength;
  } catch {
    return undefined;
  }
}

const payload = await getPayload({ config });
const context = () => ({ skipRevalidate: true });

// 사진 id → 쓰는 곳의 폴더
const usage = new Map<number | string, Set<string>>();
const addUsage = (photo: unknown, folder: string) => {
  if (typeof photo !== "number" && typeof photo !== "string") return;
  usage.set(photo, (usage.get(photo) ?? new Set()).add(folder));
};
const all = { depth: 0, pagination: false, context: context() } as const;
for (const member of (
  await payload.find({ collection: "staff-members", ...all })
).docs)
  addUsage(member.photo, staffFolder(member.kind));
for (const book of (await payload.find({ collection: "books", ...all })).docs)
  addUsage(book.cover, mediaFolders.books);
for (const banner of (await payload.find({ collection: "banners", ...all }))
  .docs)
  addUsage(banner.image, mediaFolders.banners);
const gallery = await payload.findGlobal({
  slug: "facility-gallery",
  depth: 0,
  context: context(),
});
for (const zone of gallery.zones ?? [])
  for (const item of zone.photos ?? [])
    addUsage(item.photo, mediaFolders.facilities);
const programs = await payload.findGlobal({
  slug: "treatment-programs",
  depth: 0,
  context: context(),
});
for (const item of programs.items ?? [])
  addUsage(item.photo, mediaFolders.programs);

const media = (await payload.find({ collection: "media", ...all })).docs;
const db = (payload.db as unknown as PostgresAdapter).drizzle;
const count = { moved: 0, already: 0, skipped: 0, failed: 0 };

console.log(
  `단계: ${step} / 사진 ${media.length}장 / 저장소 ${storage ? storage.bucket : "없음(로컬)"}`,
);
for (const doc of media) {
  const folders = [...(usage.get(doc.id) ?? [])];
  const label = `#${doc.id} ${doc.filename}`;
  const prefix = doc.prefix ?? "";
  if (folders.length === 0) {
    console.log(`- ${label}: 쓰는 곳 없음, 그대로 둠`);
    count.skipped += 1;
    continue;
  }
  const target = folders[0];
  if (folders.length > 1)
    console.log(
      `  (${label} 은 여러 곳에서 씀: ${folders.join(", ")} → ${target})`,
    );
  if (doc._objectKey || (prefix && prefix !== target)) {
    console.log(
      `- ${label}: 맨 위 사진이 아님(${[prefix, doc._objectKey].filter(Boolean).join("/")}), 그대로 둠`,
    );
    count.skipped += 1;
    continue;
  }
  const filename = String(doc.filename);
  const newKey = `${target}/${filename}`;

  if (step === "delete") {
    if (prefix !== target) {
      console.log(`- ${label}: 아직 복사 전이라 지우지 않음`);
      count.skipped += 1;
      continue;
    }
    const [oldSize, newSize] = [await sizeOf(filename), await sizeOf(newKey)];
    if (oldSize === undefined) {
      count.already += 1;
      continue;
    }
    if (newSize !== oldSize) {
      console.log(
        `! ${label}: 새 위치 파일이 없거나 크기가 달라 옛 파일을 지우지 않음`,
      );
      count.failed += 1;
      continue;
    }
    await client!.send(
      new s3.DeleteObjectCommand({ Bucket: storage!.bucket, Key: filename }),
    );
    console.log(`- ${label}: 옛 파일 ${filename} 지움`);
    count.moved += 1;
    continue;
  }

  if (prefix === target) {
    count.already += 1;
    continue;
  }
  const oldSize = await sizeOf(filename);
  if (step === "plan") {
    const exists = storage
      ? oldSize === undefined
        ? " (파일 없음!)"
        : ""
      : "";
    console.log(`- ${label} → ${newKey}${exists}`);
    count.moved += 1;
    continue;
  }
  if (oldSize === undefined) {
    console.log(`! ${label}: bucket 에 파일이 없어 옮기지 않음`);
    count.failed += 1;
    continue;
  }
  await client!.send(
    new s3.CopyObjectCommand({
      Bucket: storage!.bucket,
      CopySource: `${storage!.bucket}/${encodeURI(filename)}`,
      Key: newKey,
    }),
  );
  if ((await sizeOf(newKey)) !== oldSize) {
    console.log(`! ${label}: 복사본 크기가 달라 DB 를 고치지 않음`);
    count.failed += 1;
    continue;
  }
  const url = mediaFileUrl(storage!.publicUrl, filename, target);
  await db.execute(
    sql`update media set prefix = ${target}, url = ${url}, updated_at = now() where id = ${doc.id}`,
  );
  console.log(`- ${label} → ${newKey}`);
  count.moved += 1;
}

const verb = { plan: "옮길 것", copy: "옮김", delete: "옛 파일 지움" }[step];
console.log(
  `결과: ${verb} ${count.moved} / 이미 됨 ${count.already} / 그대로 둠 ${count.skipped} / 실패 ${count.failed}`,
);
process.exit(count.failed > 0 ? 1 : 0);
