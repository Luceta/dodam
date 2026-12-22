// Payload 콘텐츠를 공개 화면 타입(types.ts)으로 읽는다(Task 023-5). queries.ts 가 이 함수들을 "use cache" 로 감싼다.
// 캐시·현재 시각과 상관없는 순수 조회·변환만 둔다. 그래서 payload run 스크립트(대조 검사)에서도 같은 함수를 부를 수 있다.
// - 공개 화면은 서버 코드가 Local API 로 읽는다(overrideAccess 기본 true). REST 읽기 권한(직원만)과 상관없다.
// - 사진(media)은 depth 1 로 채워 읽고 toStaticImage 로 { src, alt } 로 바꾼다. src 는 media.url 그대로다
//   (로컬 디스크면 /api/media/file/<이름>, Supabase Storage bucket 이면 공개 https 주소, payload.config.ts).
// - 다른 문서를 가리키는 값(번역자, 팝업 연결 공지)은 1차처럼 id 만 남긴다. 상대 문서 내용을 캐시에 넣지 않으므로
//   상대를 고쳐도 이쪽 캐시를 만료할 필요가 없다(revalidate.ts 의 대응표).
// - Payload 는 빈 선택 칸을 null 로 준다. 1차 타입은 빈 칸이 없는(undefined) 꼴이라 여기서 맞춘다.
// - 값이 타입과 다르면(필수 칸이 빔 등) 조용히 넘기지 않고 던진다(provider.ts 규약).
// Payload CLI 도 이 파일을 불러오므로 server-only 를 import 하지 않는다.
import { convertLexicalToPlaintext } from "@payloadcms/richtext-lexical/plaintext"
import type { Payload } from "payload"

import { isIsoDateTime } from "../kst"
import { counselingSchedulePhrase } from "./counseling"
import { homeHero } from "./data/home-hero"
import { intakeCopy } from "./data/intake-copy"
import { editedAtOf } from "./notices"
import type {
  Banner,
  Book,
  CareerCategory,
  ClinicHours,
  ClinicHoursDay,
  ClinicInfo,
  FacilityGallery,
  FacilityZone,
  Faq,
  HomeHero,
  IntakeCopy,
  IsoDateTime,
  KstTime,
  NamedLink,
  Popup,
  PublishedNotice,
  StaffMember,
  StaticImage,
  TreatmentProgram,
  Weekday,
  WeeklyScheduleStatus,
} from "./types"

type Doc = Record<string, unknown>

// ---------------------------------------------------------------------------
// 값 꺼내기: 필수 칸이 비거나 타입이 다르면 어느 문서의 어느 칸인지 담아 던진다
// ---------------------------------------------------------------------------

function fail(where: string, key: string, expected: string): never {
  throw new Error(`${where} 의 ${key} 값이 ${expected} 이(가) 아닙니다.`)
}

function str(doc: Doc, key: string, where: string): string {
  const value = doc[key]
  if (typeof value !== "string") fail(where, key, "문자열")
  return value
}

function optStr(doc: Doc, key: string, where: string): string | undefined {
  const value = doc[key]
  if (value == null) return undefined
  if (typeof value !== "string") fail(where, key, "문자열")
  return value
}

function num(doc: Doc, key: string, where: string): number {
  const value = doc[key]
  if (typeof value !== "number") fail(where, key, "숫자")
  return value
}

function optNum(doc: Doc, key: string, where: string): number | undefined {
  const value = doc[key]
  if (value == null) return undefined
  if (typeof value !== "number") fail(where, key, "숫자")
  return value
}

function bool(doc: Doc, key: string, where: string): boolean {
  const value = doc[key]
  if (typeof value !== "boolean") fail(where, key, "참/거짓")
  return value
}

function rows(doc: Doc, key: string, where: string): Doc[] {
  const value = doc[key]
  if (value == null) return []
  if (!Array.isArray(value)) fail(where, key, "목록")
  return value as Doc[]
}

function oneOf<T extends string>(
  doc: Doc,
  key: string,
  where: string,
  values: readonly T[],
): T {
  const value = str(doc, key, where)
  if (!(values as readonly string[]).includes(value))
    fail(where, key, values.join("/"))
  return value as T
}

/** Payload date 칸(UTC ISO 문자열)을 그대로 둔다. 저장 표기가 1차 IsoDateTime 과 같다(docs/data-model.md) */
function isoDate(doc: Doc, key: string, where: string): IsoDateTime {
  return str(doc, key, where) as IsoDateTime
}

function optKstTime(doc: Doc, key: string, where: string) {
  return optStr(doc, key, where) as KstTime | undefined
}

/** 관계 칸(id 또는 채워 읽은 문서)에서 id 만 꺼낸다 */
function relationId(value: unknown, where: string): number {
  const id =
    value != null && typeof value === "object" && "id" in value
      ? (value as { id: unknown }).id
      : value
  if (typeof id !== "number") fail(where, "관계", "숫자 id")
  return id
}

const weekdays = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const
const zones = [
  "reception",
  "clinicRoom",
  "testingRoom",
  "therapyRoom",
  "counselingRoom",
] as const satisfies readonly FacilityZone[]
const careerCategories = [
  "education",
  "career",
  "affiliation",
  "award",
] as const satisfies readonly CareerCategory[]
const scheduleStatuses = [
  "open",
  "closed",
  "morningOnly",
  "afternoonOnly",
] as const satisfies readonly WeeklyScheduleStatus[]

// ---------------------------------------------------------------------------
// 변환
// ---------------------------------------------------------------------------

/**
 * media 문서 → { src, alt }. 사진이 지워져 관계가 비었으면(null) src 를 비워 화면이 자리 표시를 그리게 한다
 * (Photo 컴포넌트가 빈 src 를 자리 표시로 그린다). 쓰는 중인 사진은 media-usage.ts 가 삭제를 막는다
 */
export function toStaticImage(media: unknown, where: string): StaticImage {
  if (media == null) return { src: "", alt: "" }
  if (typeof media !== "object") fail(where, "사진", "채워 읽은 media 문서")
  const doc = media as Doc
  return { src: str(doc, "url", where), alt: str(doc, "alt", where) }
}

/**
 * 서식 텍스트(Lexical) → 1차와 같은 평문. 문단은 빈 줄, 문단 안 줄바꿈은 줄바꿈 하나다.
 * 1차 화면이 평문을 whitespace-pre-line 으로 그리므로 화면 코드를 바꾸지 않으려고 평문으로 맞춘다
 */
export function richTextToPlain(value: unknown): string {
  if (value == null) return ""
  return convertLexicalToPlaintext({
    data: value as Parameters<typeof convertLexicalToPlaintext>[0]["data"],
  })
}

export function toStaffMember(doc: Doc): StaffMember {
  const where = `staff-members ${String(doc.id)}`
  const kind = oneOf(doc, "kind", where, ["doctor", "counselor"] as const)
  const counselingDays = (
    Array.isArray(doc.counselingDays) ? doc.counselingDays : []
  ).filter((day): day is Weekday =>
    (weekdays as readonly unknown[]).includes(day),
  )
  const offersTesting = doc.offersTesting === true
  const weeklySchedule = rows(doc, "weeklySchedule", where).map((row) => ({
    day: oneOf(row, "day", where, weekdays),
    status: oneOf(row, "status", where, scheduleStatuses),
  }))
  return {
    id: relationId(doc.id, where),
    kind,
    name: str(doc, "name", where),
    title: str(doc, "title", where),
    roomNumber: optNum(doc, "roomNumber", where),
    // 상담 요일 문구는 저장하지 않고 상담 요일에서 만든다(1차 schedule 과 같은 꼴)
    schedule:
      kind === "counselor"
        ? counselingSchedulePhrase(counselingDays, offersTesting)
        : undefined,
    counselingDays: kind === "counselor" ? counselingDays : undefined,
    offersTesting: kind === "counselor" ? offersTesting : undefined,
    photo: toStaticImage(doc.photo, where),
    summary: str(doc, "summary", where),
    careers: rows(doc, "careers", where).map((row) => ({
      category: oneOf(row, "category", where, careerCategories),
      content: str(row, "content", where),
    })),
    // 1차 상담진은 진료 요일이 없다(undefined). DB 는 빈 목록이라 맞춘다
    weeklySchedule: weeklySchedule.length > 0 ? weeklySchedule : undefined,
    // 진료실별 접수 마감(원장만). 값이 없으면(마이그레이션 전 행 등) 마감 아님. 빈 문구는 없는 것으로 본다
    intakeClosed: kind === "doctor" ? doc.intakeClosed === true : undefined,
    intakeClosedNotice:
      kind === "doctor"
        ? optStr(doc, "intakeClosedNotice", where)?.trim() || undefined
        : undefined,
    order: num(doc, "order", where),
    isVisible: bool(doc, "isVisible", where),
  }
}

export function toBook(doc: Doc): Book {
  const where = `books ${String(doc.id)}`
  return {
    id: relationId(doc.id, where),
    title: str(doc, "title", where),
    cover: doc.cover == null ? undefined : toStaticImage(doc.cover, where),
    translators: (Array.isArray(doc.translators) ? doc.translators : []).map(
      (value) => relationId(value, where),
    ),
    status: oneOf(doc, "status", where, ["published", "upcoming"] as const),
    purchaseUrl: optStr(doc, "purchaseUrl", where),
    order: num(doc, "order", where),
  }
}

/** 게시 상태 공지만 받는다. 초안이면 던진다(조회가 status 로 거른다) */
export function toPublishedNotice(doc: Doc): PublishedNotice {
  const where = `notices ${String(doc.id)}`
  if (doc.status !== "published") fail(where, "status", "published")
  return {
    id: relationId(doc.id, where),
    title: str(doc, "title", where),
    body: richTextToPlain(doc.body),
    category: oneOf(doc, "category", where, ["general", "intake"] as const),
    isPinned: bool(doc, "isPinned", where),
    status: "published",
    publishedAt: isoDate(doc, "publishedAt", where),
    // 게시한 뒤 고쳤으면 홈페이지 작성일이 수정일이 된다(notices.ts noticeShownAt)
    ...optionalEditedAt(doc),
  }
}

function optionalEditedAt(doc: Doc): { editedAt?: IsoDateTime } {
  const editedAt = editedAtOf({
    publishedAt: String(doc.publishedAt),
    createdAt: typeof doc.createdAt === "string" ? doc.createdAt : null,
    updatedAt: typeof doc.updatedAt === "string" ? doc.updatedAt : null,
  })
  return editedAt ? { editedAt } : {}
}

export function toBanner(doc: Doc): Banner {
  const where = `banners ${String(doc.id)}`
  return {
    id: relationId(doc.id, where),
    image: toStaticImage(doc.image, where),
    locationLabel: str(doc, "locationLabel", where),
    order: num(doc, "order", where),
    isVisible: bool(doc, "isVisible", where),
  }
}

export function toPopup(doc: Doc): Popup {
  const where = `popups ${String(doc.id)}`
  return {
    id: relationId(doc.id, where),
    title: str(doc, "title", where),
    body: richTextToPlain(doc.body),
    linkNotice:
      doc.linkNotice == null ? undefined : relationId(doc.linkNotice, where),
    startsAt: isoDate(doc, "startsAt", where),
    endsAt: isoDate(doc, "endsAt", where),
    isActive: bool(doc, "isActive", where),
    priority: num(doc, "priority", where),
    allowHideToday: bool(doc, "allowHideToday", where),
    allowHideForever: bool(doc, "allowHideForever", where),
    contentVersion: num(doc, "contentVersion", where),
  }
}

export function toFaq(doc: Doc): Faq {
  const where = `faqs ${String(doc.id)}`
  return {
    id: relationId(doc.id, where),
    question: str(doc, "question", where),
    answer: str(doc, "answer", where),
    order: num(doc, "order", where),
  }
}

/** Global 이 한 번도 저장되지 않았으면(시드 전) 빈 값을 화면에 내보내지 않고 던진다 */
function assertSaved(doc: Doc, slug: string) {
  if (!doc.updatedAt) {
    throw new Error(
      `${slug} Global 이 비어 있습니다. pnpm seed:content 로 시드를 넣었는지 확인하세요.`,
    )
  }
}

export function toClinicHours(doc: Doc): ClinicHours {
  assertSaved(doc, "clinic-hours")
  const where = "clinic-hours"
  return {
    weekly: rows(doc, "weekly", where).map((row): ClinicHoursDay => ({
      day: oneOf(row, "day", where, weekdays),
      isClosed: bool(row, "isClosed", where),
      start: optKstTime(row, "start", where),
      end: optKstTime(row, "end", where),
      lunchStart: optKstTime(row, "lunchStart", where),
      lunchEnd: optKstTime(row, "lunchEnd", where),
    })),
  }
}

function namedLinks(doc: Doc, key: string, where: string): NamedLink[] {
  return rows(doc, key, where).map((row) => ({
    name: str(row, "name", where),
    url: str(row, "url", where),
  }))
}

export function toClinicInfo(doc: Doc): ClinicInfo {
  assertSaved(doc, "clinic-info")
  const where = "clinic-info"
  const mapPosition = (doc.mapPosition ?? {}) as Doc
  const clinicNames = doc.clinicNames
  if (
    !Array.isArray(clinicNames) ||
    !clinicNames.every((name) => typeof name === "string")
  )
    fail(where, "clinicNames", "문자열 목록")
  return {
    clinicNames,
    phone: str(doc, "phone", where),
    address: str(doc, "address", where),
    mapPosition: {
      lat: num(mapPosition, "lat", where),
      lng: num(mapPosition, "lng", where),
    },
    transit: str(doc, "transit", where),
    parking: str(doc, "parking", where),
    kakaoChannels: namedLinks(doc, "kakaoChannels", where),
    snsLinks: namedLinks(doc, "snsLinks", where),
    blogRssUrl: str(doc, "blogRssUrl", where),
    mapLinks: namedLinks(doc, "mapLinks", where),
    footerText: str(doc, "footerText", where),
    representative: optStr(doc, "representative", where),
    businessRegistrationNumber: optStr(
      doc,
      "businessRegistrationNumber",
      where,
    ),
  }
}

/**
 * 초진 접수 문구. 다음 접수 일시·마감 안내문은 intake-settings(직원이 고침)에서, 나머지는 코드 데이터에서 읽는다.
 * Global 을 한 번도 저장하지 않았거나 칸이 비었으면 코드 기본값(일시는 null, 안내문은 기본 문장)을 쓴다.
 * 접수 열림·마감(isOpen)은 여기 넣지 않는다. 그 값은 캐시하지 않고 요청마다 읽는다(lib/intake/settings.ts)
 */
export function toIntakeCopy(doc: Doc): IntakeCopy {
  const nextOpenAt = doc.nextOpenAt
  const closedNotice =
    typeof doc.closedNotice === "string" ? doc.closedNotice.trim() : ""
  return {
    ...intakeCopy,
    nextOpenAt:
      typeof nextOpenAt === "string" && isIsoDateTime(nextOpenAt)
        ? nextOpenAt
        : null,
    closedNotice: closedNotice || intakeCopy.closedNotice,
  }
}

/**
 * 홈 첫 화면 제목·설명(home-hero). 제목은 줄마다 나눠 앞뒤 공백과 빈 줄을 지운다.
 * Global 을 한 번도 저장하지 않았거나 칸이 비었으면 코드 기본 문구를 쓴다(초진 접수 문구와 같은 방식)
 */
export function toHomeHero(doc: Doc): HomeHero {
  const titleLines =
    typeof doc.title === "string"
      ? doc.title
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
      : []
  const description =
    typeof doc.description === "string" ? doc.description.trim() : ""
  return {
    titleLines: titleLines.length > 0 ? titleLines : homeHero.titleLines,
    description: description || homeHero.description,
  }
}

export function toFacilityGallery(doc: Doc): FacilityGallery {
  assertSaved(doc, "facility-gallery")
  const where = "facility-gallery"
  return {
    items: rows(doc, "items", where).map((row) => ({
      photo: toStaticImage(row.photo, where),
      caption: str(row, "caption", where),
      zone: oneOf(row, "zone", where, zones),
    })),
  }
}

/** 목록 순서에서 만든 프로그램 번호. 1 → "01" */
export function programNumber(index: number): string {
  return String(index + 1).padStart(2, "0")
}

/** 치료 프로그램. 번호는 목록 순서에서 만들고, "이런 분께"가 비어 있으면 1차처럼 undefined 로 둔다 */
export function toTreatmentPrograms(doc: Doc): TreatmentProgram[] {
  assertSaved(doc, "treatment-programs")
  const where = "treatment-programs"
  return rows(doc, "items", where).map((row, index) => {
    const target = optStr(row, "target", where)?.trim()
    return {
      number: programNumber(index),
      image: toStaticImage(row.photo, where),
      name: str(row, "name", where),
      description: str(row, "description", where),
      target: target || undefined,
    }
  })
}

// ---------------------------------------------------------------------------
// 조회: 1차 queries.ts 와 같은 거르기·순서. 순서가 같은 문서는 id 순(만든 순서)으로 둔다
// ---------------------------------------------------------------------------

async function findAll(
  payload: Payload,
  collection:
    "staff-members" | "books" | "notices" | "banners" | "popups" | "faqs",
  options: { where?: Record<string, unknown>; sort: string[]; depth: number },
): Promise<Doc[]> {
  const result = await payload.find({
    collection,
    where: options.where as never,
    sort: options.sort,
    depth: options.depth,
    pagination: false,
  })
  return result.docs as unknown as Doc[]
}

/** 공개 대상(isVisible)인 의료진·상담진, 표시 순서대로 */
export async function readStaffMembers(payload: Payload) {
  const docs = await findAll(payload, "staff-members", {
    where: { isVisible: { equals: true } },
    sort: ["order", "id"],
    depth: 1,
  })
  return docs.map(toStaffMember)
}

export async function readBooks(payload: Payload) {
  // 번역자는 id 만 쓴다. depth 1 은 표지(media)를 채우려는 것이고 번역자 문서 내용은 버린다
  const docs = await findAll(payload, "books", {
    sort: ["order", "id"],
    depth: 1,
  })
  return docs.map(toBook)
}

/** 게시 상태 공지만. 1차처럼 정렬은 부르는 쪽(sortNotices)이 한다 */
export async function readPublishedNotices(payload: Payload) {
  const docs = await findAll(payload, "notices", {
    where: { status: { equals: "published" } },
    sort: ["id"],
    depth: 0,
  })
  return docs.map(toPublishedNotice)
}

export async function readPublishedNoticeById(payload: Payload, id: number) {
  const docs = await findAll(payload, "notices", {
    where: {
      and: [{ id: { equals: id } }, { status: { equals: "published" } }],
    },
    sort: ["id"],
    depth: 0,
  })
  return docs[0] ? toPublishedNotice(docs[0]) : undefined
}

/** 공개 대상(isVisible)인 홈 사진, 표시 순서대로 */
export async function readBanners(payload: Payload) {
  const docs = await findAll(payload, "banners", {
    where: { isVisible: { equals: true } },
    sort: ["order", "id"],
    depth: 1,
  })
  return docs.map(toBanner)
}

/** 켜진 팝업, 우선순위 순서대로. 노출 기간은 부르는 쪽이 요청 시점에 거른다 */
export async function readActivePopups(payload: Payload) {
  const docs = await findAll(payload, "popups", {
    where: { isActive: { equals: true } },
    sort: ["priority", "id"],
    depth: 0,
  })
  return docs.map(toPopup)
}

export async function readFaqs(payload: Payload) {
  const docs = await findAll(payload, "faqs", {
    sort: ["order", "id"],
    depth: 0,
  })
  return docs.map(toFaq)
}

export async function readClinicHours(payload: Payload) {
  const doc = await payload.findGlobal({ slug: "clinic-hours", depth: 0 })
  return toClinicHours(doc as unknown as Doc)
}

export async function readClinicInfo(payload: Payload) {
  const doc = await payload.findGlobal({ slug: "clinic-info", depth: 0 })
  return toClinicInfo(doc as unknown as Doc)
}

export async function readIntakeCopy(payload: Payload) {
  // intake-settings 는 REST 읽기를 막아 두었다. 서버 코드는 Local API(overrideAccess 기본 true)로 읽는다
  const doc = await payload.findGlobal({ slug: "intake-settings", depth: 0 })
  return toIntakeCopy(doc as unknown as Doc)
}

export async function readHomeHero(payload: Payload) {
  const doc = await payload.findGlobal({ slug: "home-hero", depth: 0 })
  return toHomeHero(doc as unknown as Doc)
}

export async function readFacilityGallery(payload: Payload) {
  const doc = await payload.findGlobal({ slug: "facility-gallery", depth: 1 })
  return toFacilityGallery(doc as unknown as Doc)
}

export async function readTreatmentPrograms(payload: Payload) {
  const doc = await payload.findGlobal({ slug: "treatment-programs", depth: 1 })
  return toTreatmentPrograms(doc as unknown as Doc)
}
