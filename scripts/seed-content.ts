// 1차 코드 데이터 시드(Task 023-3). src/lib/content/data/* 와 public/images 사진을 2차 Payload 컬렉션·Global 로 옮긴다.
// 실행: pnpm seed:content (= pnpm payload run scripts/seed-content.ts). 접속 DB 는 .env 의 DATABASE_URL,
// 사진 저장소는 S3_* 설정이 있으면 Supabase Storage bucket, 없으면 로컬 디스크 media/ 다(payload.config.ts).
// - 다시 돌려도 중복이 생기지 않는다. id 는 DB 가 새로 매기므로(사용자 확정 2026-11-14) 자연 키로 찾는다(NATURAL_KEYS).
// - 이미 있는 문서·한 번이라도 저장된 Global 은 건너뛴다. 직원이 관리 화면에서 고친 값을 시드가 되돌리지 않게 하려는 것이다.
// - 문서 사이 참조(번역서 → 번역자, 팝업 → 공지)는 코드 데이터의 옛 id → 새 DB id 표로 잇는다.
// - 모든 Local API 호출에 context.skipRevalidate 를 넘긴다. 캐시 만료 훅(Task 023-4)이 이 값을 보고 건너뛴다.
// - users·초진 접수·열람 기록 등 1차 데이터에는 손대지 않는다. 코드 데이터 파일은 시드 원본으로 그대로 둔다.
import { readFile } from "node:fs/promises";
import path from "node:path";

import config from "@payload-config";
import { safeMediaFilename } from "../src/lib/media-filename";
import {
  getPayload,
  type CollectionSlug,
  type Payload,
  type Where,
} from "payload";

import { counselingMatrix } from "../src/lib/content/data/counseling-days";
import { banners } from "../src/lib/content/data/banners";
import { books } from "../src/lib/content/data/books";
import { clinicHours } from "../src/lib/content/data/clinic-hours";
import { clinicInfo } from "../src/lib/content/data/clinic-info";
import { facilityGallery } from "../src/lib/content/data/facility-gallery";
import { faqs } from "../src/lib/content/data/faqs";
import { notices } from "../src/lib/content/data/notices";
import { popups } from "../src/lib/content/data/popups";
import { programs } from "../src/lib/content/data/programs";
import { staffMembers } from "../src/lib/content/data/staff-members";
import type { StaticImage, Weekday } from "../src/lib/content/types";
import { mediaFolders, staffFolder } from "../src/lib/media-folder";

// Local API 호출마다 새 객체를 넘긴다. 같은 객체를 다시 쓰면 저장소 플러그인(plugin-cloud-storage afterChange)이
// 업로드 뒤 붙였다 떼는 skipCloudStorage 가 이 객체에 남는다(안쪽 update 가 req.context 를 새 객체로 바꿔
// 엉뚱한 쪽에서 지운다, payload createLocalReq getRequestContext). 그러면 두 번째 사진부터 bucket 에 올라가지 않는다
// (2026-11-17 Netlify 첫 시드: 사진 29장 중 1장만 올라감)
const seedContext = () => ({ skipRevalidate: true });
const PUBLIC_DIR = path.resolve(process.cwd(), "public");

/** 컬렉션별 "같은 문서"를 알아보는 자연 키(보고·로그용 설명) */
const NATURAL_KEYS = {
  media: "filename(원본 폴더-파일 이름)",
  "staff-members": "kind + name",
  books: "title",
  notices: "category + title",
  banners: "locationLabel",
  popups: "title",
  faqs: "question",
} as const;

type Summary = { created: number; skipped: number };
const summary = new Map<string, Summary>();

function count(slug: string, result: keyof Summary) {
  const entry = summary.get(slug) ?? { created: 0, skipped: 0 };
  entry[result] += 1;
  summary.set(slug, entry);
}

/** 자연 키로 찾고, 없으면 만든다. 있으면 건드리지 않는다. 돌려주는 값은 DB id */
async function findOrCreate(
  payload: Payload,
  collection: CollectionSlug,
  where: Where,
  create: () => Promise<{ id: number | string }>,
): Promise<number | string> {
  const found = await payload.find({
    collection,
    where,
    limit: 2,
    depth: 0,
    pagination: false,
    context: seedContext(),
  });
  if (found.docs.length > 1) {
    // 같은 키가 둘 이상이면 어느 쪽을 이을지 정할 수 없다. 조용히 고르지 않고 멈춘다
    throw new Error(
      `${collection} 에 같은 키(${JSON.stringify(where)})의 문서가 ${found.docs.length}개 있습니다. 관리 화면에서 정리한 뒤 다시 실행하세요.`,
    );
  }
  if (found.docs[0]) {
    count(collection, "skipped");
    return found.docs[0].id;
  }
  const doc = await create();
  count(collection, "created");
  return doc.id;
}

// ---------------------------------------------------------------------------
// 사진(media)
// ---------------------------------------------------------------------------

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

/**
 * 공개 화면 경로(/images/home/1.jpg)를 저장 파일 이름(home-1.jpg)으로 바꾼다.
 * 홈 사진과 내부시설 사진이 모두 1.jpg 처럼 이름이 겹쳐, 폴더 이름을 앞에 붙여 겹치지 않게 한다.
 * 겹치면 Payload 가 1-1.jpg 처럼 이름을 바꿔 저장해 다음 실행에서 같은 사진을 찾지 못한다.
 * 공백도 "-" 로 바꾼다(치료 프로그램 사진 폴더 "clinic program"). 공백이 든 다른 사진 경로는 없어 이미 넣은 사진 이름은 그대로다.
 */
function mediaFilename(src: string): string {
  const relative = src.replace(/^\/images\//, "");
  // 저장 이름 규칙(src/lib/media-filename.ts)을 Media 훅과 같이 쓴다. 한글 이름(doctors-임미정.jpg)은 Supabase Storage 가
  // 받지 않아 영문·숫자로 바뀐다. 아래 doc.filename 비교가 맞도록 훅이 만들 이름과 같은 이름으로 찾는다
  return safeMediaFilename(relative.replaceAll("/", "-"));
}

// folder: bucket 안 폴더(src/lib/media-folder.ts). 로컬 디스크에서는 prefix 칸에만 남는다
async function seedMedia(
  payload: Payload,
  image: StaticImage,
  folder: string,
): Promise<number | string> {
  const filename = mediaFilename(image.src);
  return findOrCreate(
    payload,
    "media",
    { filename: { equals: filename } },
    async () => {
      const mimetype = MIME_TYPES[path.extname(filename).toLowerCase()];
      if (!mimetype) {
        // media 는 JPG·PNG·WebP 만 받는다. 다른 형식은 변환하지 않고 멈춘다
        throw new Error(`${image.src} 는 JPG·PNG·WebP 가 아닙니다.`);
      }
      const data = await readFile(path.join(PUBLIC_DIR, image.src));
      const doc = await payload.create({
        collection: "media",
        data: { alt: image.alt, prefix: folder },
        file: { data, mimetype, name: filename, size: data.length },
        context: seedContext(),
      });
      if (doc.filename !== filename) {
        // 저장소에 같은 이름의 파일이 이미 있어 이름이 바뀌었다. 다음 실행에서 중복이 생기므로 알린다
        throw new Error(
          `${image.src} 가 ${filename} 이 아니라 ${String(doc.filename)} 로 저장되었습니다. 저장소에 남은 같은 이름 파일을 확인하세요.`,
        );
      }
      return doc;
    },
  );
}

// ---------------------------------------------------------------------------
// 서식 텍스트(Lexical)
// ---------------------------------------------------------------------------

/**
 * 1차 공지 본문(평문)을 Lexical 서식 텍스트로 바꾼다. 빈 줄로 나뉜 덩어리를 문단 하나로,
 * 문단 안의 줄바꿈은 줄바꿈 노드로 둔다. 목록·제목 같은 서식은 원문에 없어 만들지 않는다.
 */
function plainTextToLexical(text: string) {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((block) => block.split("\n"))
    .filter((lines) => lines.some((line) => line.trim() !== ""));
  return {
    root: {
      type: "root",
      format: "",
      indent: 0,
      version: 1,
      direction: "ltr",
      children: paragraphs.map((lines) => ({
        type: "paragraph",
        format: "",
        indent: 0,
        version: 1,
        direction: "ltr",
        textFormat: 0,
        textStyle: "",
        children: lines.flatMap((line, index) => [
          ...(index > 0 ? [{ type: "linebreak", version: 1 }] : []),
          ...(line === ""
            ? []
            : [
                {
                  type: "text",
                  text: line,
                  format: 0,
                  style: "",
                  mode: "normal",
                  detail: 0,
                  version: 1,
                },
              ]),
        ]),
      })),
    },
  };
}

// ---------------------------------------------------------------------------
// 상담 요일(data/counseling-days.ts 의 한국어 요일 → Weekday)
// ---------------------------------------------------------------------------

const koreanWeekdays: Record<string, Weekday> = {
  월: "mon",
  화: "tue",
  수: "wed",
  목: "thu",
  금: "fri",
  토: "sat",
};

function counselingFields(oldId: number) {
  const row = counselingMatrix.find(({ memberId }) => memberId === oldId);
  if (!row) return { counselingDays: [], offersTesting: false };
  return {
    counselingDays: Object.keys(row.days).map((label) => {
      const day = koreanWeekdays[label];
      if (!day) throw new Error(`상담 요일 "${label}"을 알 수 없습니다.`);
      return day;
    }),
    offersTesting: (row.services as readonly string[]).includes("심리검사"),
  };
}

// ---------------------------------------------------------------------------
// Global: 한 번이라도 저장된 적이 있으면 건너뛴다(저장 전에는 updatedAt 이 없다)
// ---------------------------------------------------------------------------

async function seedGlobal(
  payload: Payload,
  slug:
    "clinic-hours" | "clinic-info" | "facility-gallery" | "treatment-programs",
  build: () => Promise<Record<string, unknown>>,
) {
  const current = await payload.findGlobal({
    slug,
    depth: 0,
    context: seedContext(),
  });
  if (current.updatedAt) {
    count(slug, "skipped");
    return;
  }
  await payload.updateGlobal({
    slug,
    data: await build(),
    context: seedContext(),
  });
  count(slug, "created");
}

// ---------------------------------------------------------------------------

async function main() {
  // 접속 대상을 먼저 알린다(호스트 이름만, 계정·비밀번호는 출력하지 않는다)
  const dbHost = new URL(process.env.DATABASE_URL ?? "postgres://-").hostname;
  console.log(`DB 호스트: ${dbHost}`);
  console.log(
    `사진 저장소: ${process.env.S3_BUCKET?.trim() ? `Supabase Storage bucket ${process.env.S3_BUCKET.trim()}` : "로컬 디스크 media/"}`,
  );
  // 개발 모드로 시작하면 Payload 가 DB 스키마를 코드에 맞추는 push 를 돈다(@payloadcms/db-postgres connect).
  // 로컬이 아닌 DB(운영)에 그렇게 붙으면 마이그레이션 기록과 어긋나므로 production 모드로만 실행하게 막는다
  const isLocalDb = ["localhost", "127.0.0.1", "::1"].includes(dbHost);
  if (!isLocalDb && process.env.NODE_ENV !== "production") {
    throw new Error(
      "로컬이 아닌 DB 입니다. 마이그레이션을 먼저 적용하고 NODE_ENV=production 으로 실행하세요.",
    );
  }

  const payload = await getPayload({ config });

  // 의료진·상담진: 코드 데이터 순서(원장 → 상담진, 옛 id 순)대로 만든다
  const staffIds = new Map<number, number | string>();
  for (const member of [...staffMembers].sort((a, b) => a.id - b.id)) {
    const newId = await findOrCreate(
      payload,
      "staff-members",
      {
        and: [
          { kind: { equals: member.kind } },
          { name: { equals: member.name } },
        ],
      },
      async () =>
        payload.create({
          collection: "staff-members",
          data: {
            kind: member.kind,
            name: member.name,
            title: member.title,
            roomNumber: member.roomNumber,
            photo: await seedMedia(
              payload,
              member.photo,
              staffFolder(member.kind),
            ),
            summary: member.summary,
            careers: member.careers.map(({ category, content }) => ({
              category,
              content,
            })),
            weeklySchedule: member.weeklySchedule?.map(({ day, status }) => ({
              day,
              status,
            })),
            // 상담 요일 문구(schedule)는 저장하지 않는다. 공개 화면이 counselingDays 에서 만든다(Task 023-5)
            ...(member.kind === "counselor"
              ? counselingFields(member.id)
              : { counselingDays: [], offersTesting: false }),
            order: member.order,
            isVisible: member.isVisible,
          },
          context: seedContext(),
        }),
    );
    staffIds.set(member.id, newId);
  }

  function staffId(oldId: number) {
    const id = staffIds.get(oldId);
    if (id == null)
      throw new Error(`의료진·상담진 옛 id ${oldId} 가 없습니다.`);
    return id;
  }

  for (const book of books) {
    await findOrCreate(
      payload,
      "books",
      { title: { equals: book.title } },
      async () =>
        payload.create({
          collection: "books",
          data: {
            title: book.title,
            cover: book.cover
              ? await seedMedia(payload, book.cover, mediaFolders.books)
              : undefined,
            translators: book.translators.map(staffId),
            status: book.status,
            purchaseUrl: book.purchaseUrl,
            order: book.order,
          },
          context: seedContext(),
        }),
    );
  }

  const noticeIds = new Map<number, number | string>();
  for (const notice of notices) {
    const newId = await findOrCreate(
      payload,
      "notices",
      {
        and: [
          { category: { equals: notice.category } },
          { title: { equals: notice.title } },
        ],
      },
      () =>
        payload.create({
          collection: "notices",
          data: {
            title: notice.title,
            // 본문이 없는 공지는 비워 둔다
            body: notice.body ? plainTextToLexical(notice.body) : undefined,
            category: notice.category,
            isPinned: notice.isPinned,
            status: notice.status,
            publishedAt: notice.publishedAt,
          },
          context: seedContext(),
        }),
    );
    noticeIds.set(notice.id, newId);
  }

  for (const banner of banners) {
    await findOrCreate(
      payload,
      "banners",
      { locationLabel: { equals: banner.locationLabel } },
      async () =>
        payload.create({
          collection: "banners",
          data: {
            image: await seedMedia(payload, banner.image, mediaFolders.banners),
            locationLabel: banner.locationLabel,
            order: banner.order,
            isVisible: banner.isVisible,
          },
          context: seedContext(),
        }),
    );
  }

  // 1차 팝업은 원문이 없어 비어 있다(사용자 결정 2026-11-03). 생기면 같은 규칙으로 옮긴다
  for (const popup of popups) {
    await findOrCreate(
      payload,
      "popups",
      { title: { equals: popup.title } },
      () => {
        const linkNotice =
          popup.linkNotice == null
            ? undefined
            : noticeIds.get(popup.linkNotice);
        if (popup.linkNotice != null && linkNotice == null) {
          throw new Error(
            `팝업이 가리키는 공지 옛 id ${popup.linkNotice} 가 없습니다.`,
          );
        }
        return payload.create({
          collection: "popups",
          data: {
            title: popup.title,
            body: popup.body ? plainTextToLexical(popup.body) : undefined,
            linkNotice,
            startsAt: popup.startsAt,
            endsAt: popup.endsAt,
            isActive: popup.isActive,
            priority: popup.priority,
            allowHideToday: popup.allowHideToday,
            allowHideForever: popup.allowHideForever,
            contentVersion: popup.contentVersion,
          },
          context: seedContext(),
        });
      },
    );
  }

  for (const faq of faqs) {
    await findOrCreate(
      payload,
      "faqs",
      { question: { equals: faq.question } },
      () =>
        payload.create({
          collection: "faqs",
          data: {
            question: faq.question,
            answer: faq.answer,
            order: faq.order,
          },
          context: seedContext(),
        }),
    );
  }

  await seedGlobal(payload, "clinic-hours", async () => ({
    weekly: clinicHours.weekly.map((day) => ({ ...day })),
  }));

  await seedGlobal(payload, "clinic-info", async () => ({
    ...clinicInfo,
    clinicNames: [...clinicInfo.clinicNames],
    mapPosition: { ...clinicInfo.mapPosition },
    kakaoChannels: clinicInfo.kakaoChannels.map((link) => ({ ...link })),
    snsLinks: clinicInfo.snsLinks.map((link) => ({ ...link })),
    mapLinks: clinicInfo.mapLinks.map((link) => ({ ...link })),
  }));

  await seedGlobal(payload, "facility-gallery", async () => {
    const zones = [];
    // 목록 순서가 표시 순서라 시설 순서 → 시설 안 사진 순서대로 올린다
    for (const zone of facilityGallery.zones) {
      const photos = [];
      for (const item of zone.photos) {
        photos.push({
          photo: await seedMedia(payload, item.photo, mediaFolders.facilities),
          caption: item.caption,
        });
      }
      zones.push({ name: zone.name, photos });
    }
    return { zones };
  });

  // 치료 프로그램 4종(원문 순서). 번호는 저장하지 않고 공개 화면이 순서에서 만든다
  await seedGlobal(payload, "treatment-programs", async () => {
    const items = [];
    for (const program of programs) {
      items.push({
        photo: await seedMedia(payload, program.image, mediaFolders.programs),
        name: program.name,
        description: program.description,
        target: program.target,
      });
    }
    return { items };
  });

  console.log("\n결과(만듦 / 이미 있어 건너뜀)");
  for (const [slug, { created, skipped }] of summary) {
    const key = NATURAL_KEYS[slug as keyof typeof NATURAL_KEYS] ?? "저장 이력";
    console.log(`- ${slug}: ${created} / ${skipped}  (키: ${key})`);
  }
  console.log("\n의료진·상담진 옛 id → 새 id");
  for (const member of staffMembers) {
    console.log(
      `- ${member.id} ${member.name} → ${String(staffIds.get(member.id))}`,
    );
  }
  console.log("\n공지 옛 id → 새 id");
  for (const notice of notices) {
    console.log(`- ${notice.id} → ${String(noticeIds.get(notice.id))}`);
  }
}

// payload run 은 모듈을 불러온 뒤 끝나므로 작업이 끝날 때까지 기다린다. 실패하면 0 이 아닌 코드로 끝낸다
try {
  await main();
  process.exit(0);
} catch (error) {
  console.error(error);
  process.exit(1);
}
