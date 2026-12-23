"use server"

import { headers } from "next/headers"
import type { Payload, PayloadRequest } from "payload"

import { logActionError } from "@/lib/action-log"
import { getContentPayload } from "@/lib/content/payload-client"
import { lockInTransaction, withTransaction } from "@/lib/db-transaction"
import type { CareerCategory } from "@/lib/content/types"

import {
  checkDoctorRooms,
  keptDoctorRooms,
  mergeCounselorCareers,
  mergeDoctorCareers,
  parseCounselors,
  parseDoctors,
  parseFacilityZones,
  parseFaqItems,
  parseBannerItems,
  parseBookCovers,
  parseBookRemovals,
  parseNewBooks,
  parseHomeHero,
  parseProgramItems,
  planBannerSave,
  planBookRemoval,
  planFaqSave,
  parseDocIds,
  planStaffSave,
} from "./content-input"
import { parseClinicHours } from "./clinic-hours-input"
import { canUseContentScreen, type ContentScreen } from "./content-roles"
import { NEW_DOCTOR_TITLE } from "./content-types"
import type { CounselorSaveRow, DoctorSaveRow } from "./staff-edit"

// 2차 콘텐츠 관리 화면의 저장 Server Action(Task 024-1). 화면 동작(Task 024-2)이 저장 버튼에서 부른다.
// 흐름은 1차 actions.ts 와 같다: 로그인·isActive·역할 재검사 → 입력 검증(content-input.ts) → Local API 저장 → 결과 반환.
// - Server Action 은 화면을 거치지 않고 직접 POST 로도 불릴 수 있어 함수마다 권한을 다시 본다.
// - 저장은 로그인한 사람의 권한으로 한다(overrideAccess: false + user). 컬렉션·Global 접근 규칙이 한 번 더 막는다.
// - 예외를 화면에 던지지 않고 { ok: false, message } 로 돌려준다. 문구는 한국어, 입력값·내부 오류는 담지 않는다.
// - 캐시 만료는 컬렉션·Global 의 저장 훅(src/lib/content/revalidate.ts)이 한다. Local API 저장도 같은 훅을 탄다.
// - 문서 여러 건을 고치는 저장(의료진·상담진·자주 묻는 질문)은 한 트랜잭션으로 묶어, 중간에 실패하면 모두 되돌린다.
// - 사진 파일은 여기로 받지 않는다. 브라우저가 /api/media(또는 Blob 직접 업로드)로 먼저 올리고 media id 만 넘긴다.

export type ContentSaveResult = { ok: true } | { ok: false; message: string }

/** 의료진·상담진 저장 결과. 성공하면 새로 만든 사람의 id 를 화면 목록의 새 사람 순서대로 돌려준다 */
export type StaffSaveResult =
  { ok: true; createdIds: number[] } | { ok: false; message: string }

/** 자주 묻는 질문 저장 결과. 성공하면 저장된 목록(표시 순서대로, 새 질문의 id 포함)을 돌려준다(Task 024-4) */
/** 홈 사진 저장 결과. 성공하면 저장된 목록(캐러셀 순서대로, 새 사진의 id 포함)을 돌려준다 */
export type BannerSaveResult =
  | {
      ok: true
      banners: { id: number; mediaId: number | null }[]
    }
  | { ok: false; message: string }

export type FaqSaveResult =
  | { ok: true; faqs: { id: number; question: string; answer: string }[] }
  | { ok: false; message: string }

const DENIED = "이 화면을 저장할 권한이 없습니다. 다시 로그인해 주세요."
const FAILED = "저장하지 못했습니다. 잠시 후 다시 시도해 주세요."
const MISSING_PHOTO =
  "고른 사진을 찾을 수 없습니다. 사진을 다시 올린 뒤 저장해 주세요."

type User = NonNullable<PayloadRequest["user"]>
type Auth = { payload: Payload; user: User }

async function requireScreen(screen: ContentScreen): Promise<Auth | null> {
  const payload = await getContentPayload()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || !canUseContentScreen(user, screen)) return null
  return { payload, user }
}

/**
 * 통째 저장을 화면마다 하나씩 차례로 돌리는 잠금 키(트랜잭션이 끝날 때 풀린다). 두 관리자가 같은 화면을 동시에 저장하면
 * 뒤의 저장은 앞의 저장이 끝난 뒤의 DB 를 읽는다. 진료실 검사가 서로의 새 원장을 보고, 같은 행을 반대 순서로 고쳐 생기던 교착도 없다
 */
const CONTENT_SAVE_LOCK = {
  doctors: 72_011_080,
  counselors: 72_011_081,
  faq: 72_011_082,
  banners: 72_011_083,
} as const

/** 화면이 넘긴 media id 가 모두 있는지 */
async function allMediaExist(
  payload: Payload,
  ids: readonly number[],
  req?: Partial<PayloadRequest>,
): Promise<boolean> {
  const unique = [...new Set(ids)]
  if (unique.length === 0) return true
  const { totalDocs } = await payload.count({
    collection: "media",
    where: { id: { in: unique } },
    req,
  })
  return totalDocs === unique.length
}

// ---------------------------------------------------------------------------
// 내부시설
// ---------------------------------------------------------------------------

/**
 * 내부시설 시설 목록을 통째로 저장한다. 시설 순서가 탭 순서, 시설 안 사진 순서가 사진 순서다.
 * 화면에서 지운 시설은 목록에 없으므로 그 사진 줄과 함께 빠진다(사진 media 는 남는다). 시설 이름은 다듬어 저장한다
 */
export async function saveFacilityGallery(
  zones: { name: string; photos: { mediaId: number; caption: string }[] }[],
): Promise<ContentSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("facilities")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseFacilityZones(zones)
    if (!parsed.ok) return parsed
    const { payload, user } = auth
    if (
      !(await allMediaExist(
        payload,
        parsed.value.flatMap(({ photos }) =>
          photos.map(({ mediaId }) => mediaId),
        ),
      ))
    )
      return { ok: false, message: MISSING_PHOTO }
    // Global 한 건 저장이라 Payload 가 스스로 트랜잭션 하나로 처리한다
    await payload.updateGlobal({
      slug: "facility-gallery",
      data: {
        zones: parsed.value.map(({ name, photos }) => ({
          name,
          photos: photos.map(({ mediaId, caption }) => ({
            photo: mediaId,
            caption,
          })),
        })),
      },
      depth: 0,
      overrideAccess: false,
      user,
    })
    return { ok: true }
  } catch (error) {
    logActionError(auth?.payload, "내부시설 저장", error)
    return { ok: false, message: FAILED }
  }
}

// ---------------------------------------------------------------------------
// 의료진·상담진
// ---------------------------------------------------------------------------

/** 같은 구분(원장·상담진)의 지금 문서. 문서별 진료실 번호와 약력을 돌려준다 */
async function readStaffOfKind(
  payload: Payload,
  kind: "doctor" | "counselor",
  req: Partial<PayloadRequest>,
) {
  const { docs } = await payload.find({
    collection: "staff-members",
    where: { kind: { equals: kind } },
    depth: 0,
    pagination: false,
    select: { roomNumber: true, careers: true },
    req,
  })
  // select 로 고른 칸만 오므로 필요한 꼴로 맞춘다
  const rows = docs as unknown as {
    id: number
    roomNumber?: number | null
    careers?: { category: string; content: string }[] | null
  }[]
  return new Map(
    rows.map((doc) => [
      Number(doc.id),
      {
        roomNumber: doc.roomNumber ?? null,
        careers: (doc.careers ?? []).map(({ category, content }) => ({
          category: category as CareerCategory,
          content,
        })),
      },
    ]),
  )
}

/** 새 상담진의 표시 순서: 지금 가장 뒤(의료진·상담진 전체에서 가장 큰 순서) 다음 */
async function nextStaffOrder(
  payload: Payload,
  req: Partial<PayloadRequest>,
): Promise<number> {
  const { docs } = await payload.find({
    collection: "staff-members",
    sort: "-order",
    limit: 1,
    depth: 0,
    select: { order: true },
    req,
  })
  const last = Number((docs[0] as { order?: unknown } | undefined)?.order)
  return Number.isFinite(last) ? last + 1 : 1
}

/**
 * 원장 목록을 통째로 저장한다(이름·한 줄 약력·사진·진료 요일·약력). 지금 DB 의 원장과 대조해
 * 화면에서 × 로 뺀 원장(deletedIds)은 지우고(완전 삭제, 사용자 결정 2026-11-14), id 없는 줄은 새 원장으로 만든다.
 * 기존 원장의 진료실은 바꾸지 않고, 새 원장은 비어 있는 진료실에 넣는다.
 * 약력은 화면의 세 칸(학력·수련, 경력, 학회·자격·연수)으로 바꾸고, 칸이 없는 수상·논문 줄은 DB 값 그대로 둔다.
 * 고치는 칸만 update 에 넣어 진료실 접수 마감·노출·순서 같은 다른 칸은 그대로 남는다.
 * 원장의 표시 순서는 진료실 번호와 같다(지우고 새로 넣어도 같은 자리에 보인다).
 * 지운 원장의 번역서 연결은 함께 빠진다(books 관계 ON DELETE CASCADE). 사진 media 문서는 지우지 않는다
 */
export async function saveDoctors(
  doctors: DoctorSaveRow[],
  /** 화면에서 × 로 뺀 기존 원장 id. 여기 있는 원장만 지운다(목록에 없다고 지우지 않는다) */
  deletedIds: number[],
): Promise<StaffSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("doctors")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseDoctors(doctors)
    if (!parsed.ok) return parsed
    const { payload, user } = auth
    return await withTransaction<StaffSaveResult>(
      auth.payload,
      async (req) => {
        await lockInTransaction(payload, req, CONTENT_SAVE_LOCK.doctors)
        const current = await readStaffOfKind(payload, "doctor", req)
        const plan = planStaffSave(
          [...current.keys()],
          parsed.value,
          "원장",
          parseDocIds(deletedIds),
        )
        if (!plan.ok) return plan
        const { creates, updates, deletes } = plan.value
        const roomProblem = checkDoctorRooms(
          keptDoctorRooms(
            new Map(
              [...current].map(([id, doctor]) => [
                id,
                doctor.roomNumber ?? null,
              ]),
            ),
            deletes,
          ),
          creates.map(({ roomNumber }) => roomNumber ?? 0),
        )
        if (roomProblem) return { ok: false, message: roomProblem }
        if (
          !(await allMediaExist(
            payload,
            parsed.value.map(({ photoMediaId }) => photoMediaId),
            req,
          ))
        )
          return { ok: false, message: MISSING_PHOTO }
        const options = { depth: 0, overrideAccess: false, user, req } as const
        for (const id of deletes) {
          await payload.delete({ collection: "staff-members", id, ...options })
        }
        for (const doctor of updates) {
          const existing = current.get(doctor.id)?.careers ?? []
          await payload.update({
            collection: "staff-members",
            id: doctor.id,
            data: {
              name: doctor.name,
              summary: doctor.summary,
              photo: doctor.photoMediaId,
              weeklySchedule: doctor.weeklySchedule,
              careers: mergeDoctorCareers(existing, doctor.careers),
            },
            ...options,
          })
        }
        const createdIds: number[] = []
        for (const doctor of creates) {
          const room = doctor.roomNumber ?? 0
          const created = await payload.create({
            collection: "staff-members",
            data: {
              kind: "doctor",
              name: doctor.name,
              title: NEW_DOCTOR_TITLE,
              roomNumber: room,
              photo: doctor.photoMediaId,
              summary: doctor.summary,
              careers: mergeDoctorCareers([], doctor.careers),
              weeklySchedule: doctor.weeklySchedule,
              order: room,
              isVisible: true,
            },
            ...options,
          })
          createdIds.push(Number(created.id))
        }
        return { ok: true, createdIds }
      },
      { user: auth.user },
    )
  } catch (error) {
    logActionError(auth?.payload, "의료진 저장", error)
    return { ok: false, message: FAILED }
  }
}

/**
 * 상담진 목록을 통째로 저장한다(이름·사진·상담 요일·약력). 지금 DB 의 상담진과 대조해
 * 화면에서 × 로 뺀 상담진(deletedIds)은 지우고(완전 삭제), id 없는 줄은 새 상담진으로 만들어 맨 뒤에 둔다.
 * 약력의 빈 줄은 빼고 저장한다. 화면에 없는 약력 구분(학력·수련, 수상·논문) 줄은 그대로 둔다
 */
export async function saveCounselors(
  counselors: CounselorSaveRow[],
  deletedIds: number[],
): Promise<StaffSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("counselors")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseCounselors(counselors)
    if (!parsed.ok) return parsed
    const { payload, user } = auth
    return await withTransaction<StaffSaveResult>(
      auth.payload,
      async (req) => {
        await lockInTransaction(payload, req, CONTENT_SAVE_LOCK.counselors)
        const current = await readStaffOfKind(payload, "counselor", req)
        const plan = planStaffSave(
          [...current.keys()],
          parsed.value,
          "상담진",
          parseDocIds(deletedIds),
        )
        if (!plan.ok) return plan
        const { creates, updates, deletes } = plan.value
        if (
          !(await allMediaExist(
            payload,
            parsed.value.map(({ photoMediaId }) => photoMediaId),
            req,
          ))
        )
          return { ok: false, message: MISSING_PHOTO }
        const options = { depth: 0, overrideAccess: false, user, req } as const
        for (const id of deletes) {
          await payload.delete({ collection: "staff-members", id, ...options })
        }
        for (const counselor of updates) {
          const existing = current.get(counselor.id)?.careers ?? []
          await payload.update({
            collection: "staff-members",
            id: counselor.id,
            data: {
              name: counselor.name,
              photo: counselor.photoMediaId,
              counselingDays: counselor.counselingDays,
              careers: mergeCounselorCareers(existing, counselor.careers),
            },
            ...options,
          })
        }
        const createdIds: number[] = []
        let order = creates.length > 0 ? await nextStaffOrder(payload, req) : 0
        for (const counselor of creates) {
          const title = counselor.title ?? ""
          const created = await payload.create({
            collection: "staff-members",
            data: {
              kind: "counselor",
              name: counselor.name,
              title,
              photo: counselor.photoMediaId,
              // 한 줄 약력은 스키마 필수인데 공개 상담진 화면은 쓰지 않는다(상담 요일 문구는 요일에서 만든다). 직함으로 채운다
              summary: title,
              counselingDays: counselor.counselingDays,
              careers: mergeCounselorCareers([], counselor.careers),
              order: order++,
              isVisible: true,
            },
            ...options,
          })
          createdIds.push(Number(created.id))
        }
        return { ok: true, createdIds }
      },
      { user: auth.user },
    )
  } catch (error) {
    logActionError(auth?.payload, "상담진 저장", error)
    return { ok: false, message: FAILED }
  }
}

// ---------------------------------------------------------------------------
// 치료 프로그램
// ---------------------------------------------------------------------------

/**
 * 치료 프로그램 목록을 통째로 저장한다(사진·이름·설명·"이런 분께"). 목록 순서가 번호(01~) 순서다.
 * 프로그램 수는 지금 DB 와 같아야 한다(더하거나 빼지 않는다, parseProgramItems).
 * 옛 사진 media 문서는 지우지 않는다(의료진 사진 바꾸기와 같다)
 */
export async function saveTreatmentPrograms(
  programs: {
    photoMediaId: number
    name: string
    description: string
    target?: string
  }[],
): Promise<ContentSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("programs")
    if (!auth) return { ok: false, message: DENIED }
    const { payload, user } = auth
    return await withTransaction(
      auth.payload,
      async (req) => {
        // 같은 트랜잭션에서 지금 프로그램 수를 읽어 대조한다
        const current = (await payload.findGlobal({
          slug: "treatment-programs",
          depth: 0,
          req,
        })) as { items?: unknown[] | null }
        const parsed = parseProgramItems(programs, current.items?.length ?? 0)
        if (!parsed.ok) return parsed
        if (
          !(await allMediaExist(
            payload,
            parsed.value.map(({ photoMediaId }) => photoMediaId),
            req,
          ))
        )
          return { ok: false, message: MISSING_PHOTO }
        await payload.updateGlobal({
          slug: "treatment-programs",
          data: {
            items: parsed.value.map(
              ({ photoMediaId, name, description, target }) => ({
                photo: photoMediaId,
                name,
                description,
                // 비운 "이런 분께"는 빈 값(null)으로 저장한다
                target: target ?? null,
              }),
            ),
          },
          depth: 0,
          overrideAccess: false,
          user,
          req,
        })
        return { ok: true }
      },
      { user: auth.user },
    )
  } catch (error) {
    logActionError(auth?.payload, "치료 프로그램 저장", error)
    return { ok: false, message: FAILED }
  }
}

// ---------------------------------------------------------------------------
// 자주 묻는 질문
// ---------------------------------------------------------------------------

/**
 * 질문 목록을 통째로 저장한다. 지금 DB 와 대조해 새 질문은 만들고, 있는 질문은 고치고, 화면에서 지운 질문(deletedIds)만 지운다.
 * 표시 순서는 목록 순서(1, 2, 3…)다. 질문·답이 비면 거부한다. id 없는 줄이 새 질문이다.
 * 성공하면 저장된 목록을 돌려준다. 화면은 이 값으로 새 질문에 id 를 붙여, 바로 다시 저장해도 질문이 또 만들어지지 않게 한다
 */
export async function saveFaqs(
  faqs: { id?: number | null; question: string; answer: string }[],
  deletedIds: number[],
): Promise<FaqSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("faq")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseFaqItems(faqs)
    if (!parsed.ok) return parsed
    const { payload, user } = auth
    return await withTransaction<FaqSaveResult>(
      auth.payload,
      async (req) => {
        await lockInTransaction(payload, req, CONTENT_SAVE_LOCK.faq)
        const { docs } = await payload.find({
          collection: "faqs",
          depth: 0,
          pagination: false,
          select: { order: true },
          req,
        })
        const plan = planFaqSave(
          docs.map((doc) => Number(doc.id)),
          parsed.value,
          parseDocIds(deletedIds),
        )
        if (!plan.ok) return plan
        const options = { depth: 0, overrideAccess: false, user, req } as const
        for (const id of plan.value.deletes) {
          await payload.delete({ collection: "faqs", id, ...options })
        }
        for (const { id, ...data } of plan.value.updates) {
          await payload.update({ collection: "faqs", id, data, ...options })
        }
        for (const data of plan.value.creates) {
          await payload.create({ collection: "faqs", data, ...options })
        }
        // 같은 트랜잭션 안에서 다시 읽어 저장된 그대로(앞뒤 공백 정리 뒤, 표시 순서대로) 돌려준다
        const saved = await payload.find({
          collection: "faqs",
          sort: ["order", "id"],
          depth: 0,
          pagination: false,
          select: { question: true, answer: true },
          req,
        })
        return {
          ok: true,
          faqs: saved.docs.map((doc) => ({
            id: Number(doc.id),
            question: String(doc.question ?? ""),
            answer: String(doc.answer ?? ""),
          })),
        }
      },
      { user: auth.user },
    )
  } catch (error) {
    logActionError(auth?.payload, "자주 묻는 질문 저장", error)
    return { ok: false, message: FAILED }
  }
}

// ---------------------------------------------------------------------------
// 홈 첫 화면
// ---------------------------------------------------------------------------

/** 홈 첫 화면 제목·설명을 저장한다. 문서 하나라 트랜잭션으로 묶지 않는다 */
export async function saveHomeHero(input: {
  title: string
  description: string
}): Promise<ContentSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("home")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseHomeHero(input)
    if (!parsed.ok) return parsed
    await auth.payload.updateGlobal({
      slug: "home-hero",
      data: parsed.value,
      depth: 0,
      overrideAccess: false,
      user: auth.user,
    })
    return { ok: true }
  } catch (error) {
    logActionError(auth?.payload, "홈 첫 화면 저장", error)
    return { ok: false, message: FAILED }
  }
}

// ---------------------------------------------------------------------------
// 진료시간
// ---------------------------------------------------------------------------

/**
 * 월~일 진료시간을 통째로 저장한다. 시각 순서 규칙은 Global 저장 훅과 같은 함수로 먼저 보고(parseClinicHours),
 * 어긋나면 그 문구를 화면에 돌려준다. 문서 하나라 트랜잭션으로 묶지 않는다
 */
export async function saveClinicHours(
  weekly: {
    day: string
    isClosed: boolean
    start: string
    end: string
    lunchStart: string
    lunchEnd: string
  }[],
): Promise<ContentSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("hours")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseClinicHours(weekly)
    if (!parsed.ok) return parsed
    await auth.payload.updateGlobal({
      slug: "clinic-hours",
      data: {
        weekly: parsed.value.map((row) => ({
          day: row.day,
          isClosed: row.isClosed,
          // 비운 칸은 빈 값(null)으로 저장한다
          start: row.start ?? null,
          end: row.end ?? null,
          lunchStart: row.lunchStart ?? null,
          lunchEnd: row.lunchEnd ?? null,
        })),
      },
      depth: 0,
      overrideAccess: false,
      user: auth.user,
    })
    return { ok: true }
  } catch (error) {
    logActionError(auth?.payload, "진료시간 저장", error)
    return { ok: false, message: FAILED }
  }
}

// ---------------------------------------------------------------------------
// 홈 사진
// ---------------------------------------------------------------------------

/**
 * 홈 사진(캐러셀) 목록을 통째로 저장한다(사진·설명·노출, 목록 순서가 캐러셀 순서).
 * 자주 묻는 질문과 같이 한 트랜잭션에서 지우기 → 고치기 → 만들기를 하고, 중간에 실패하면 모두 되돌린다.
 * 옛 사진 media 문서는 지우지 않는다(다른 화면과 같다)
 */
export async function saveBanners(
  banners: {
    id?: number | null
    mediaId: number | null
    locationLabel: string
    isVisible: boolean
  }[],
  deletedIds: number[],
): Promise<BannerSaveResult> {
  let auth: Auth | null = null
  try {
    // 홈 사진 캐러셀은 홈 첫 화면 관리 화면 안에 있다(같은 역할)
    auth = await requireScreen("home")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseBannerItems(banners)
    if (!parsed.ok) return parsed
    const { payload, user } = auth
    return await withTransaction<BannerSaveResult>(
      auth.payload,
      async (req) => {
        await lockInTransaction(payload, req, CONTENT_SAVE_LOCK.banners)
        if (
          !(await allMediaExist(
            payload,
            parsed.value.map(({ mediaId }) => mediaId),
            req,
          ))
        )
          return { ok: false, message: MISSING_PHOTO }
        const { docs } = await payload.find({
          collection: "banners",
          depth: 0,
          pagination: false,
          select: { order: true },
          req,
        })
        const plan = planBannerSave(
          docs.map((doc) => Number(doc.id)),
          parsed.value,
          parseDocIds(deletedIds),
        )
        if (!plan.ok) return plan
        const options = { depth: 0, overrideAccess: false, user, req } as const
        for (const id of plan.value.deletes) {
          await payload.delete({ collection: "banners", id, ...options })
        }
        for (const { id, ...data } of plan.value.updates) {
          await payload.update({ collection: "banners", id, data, ...options })
        }
        for (const data of plan.value.creates) {
          await payload.create({ collection: "banners", data, ...options })
        }
        // 같은 트랜잭션 안에서 다시 읽어 화면이 새 사진의 id 를 받게 한다
        const saved = await payload.find({
          collection: "banners",
          sort: ["order", "id"],
          depth: 0,
          pagination: false,
          select: { image: true },
          req,
        })
        return {
          ok: true,
          banners: saved.docs.map((doc) => ({
            id: Number(doc.id),
            mediaId: typeof doc.image === "number" ? doc.image : null,
          })),
        }
      },
      { user: auth.user },
    )
  } catch (error) {
    logActionError(auth?.payload, "홈 사진 저장", error)
    return { ok: false, message: FAILED }
  }
}

// ---------------------------------------------------------------------------
// 역서(표지 바꾸기·새 역서·지우기)
// ---------------------------------------------------------------------------

/** 역서 저장 결과. 성공하면 새 역서의 화면 임시 id 와 만든 책 id 를 짝지어 돌려준다 */
export type BookSaveResult =
  | { ok: true; created: { tempId: number; id: number }[] }
  | { ok: false; message: string }

/**
 * 의료진 화면의 역서를 저장한다. 이미 있는 책은 표지(media)만 바꾸고, "+ 역서 추가"로 만든 책은 그 원장을
 * 번역자로 해서 만든다(출간 상태 "출간", 순서는 맨 뒤). 원장 줄의 역서 ×로 뺀 책은 그 원장 혼자 번역했으면 지우고,
 * 함께 번역했으면 그 원장만 번역자에서 뺀다(planBookRemoval, DB 의 지금 번역자 목록 기준).
 * 권한은 의료진 화면과 같다(books 수정·삭제 = 원장·관리자). 캐시 만료는 books 의 저장·삭제 훅이 한다.
 * 한 트랜잭션으로 고치고, 옛 표지 media 문서는 지우지 않는다(다른 화면과 같다)
 */
export async function saveBooks(
  covers: { id: number; coverMediaId: number | null }[],
  creates: {
    tempId: number
    doctorId: number
    title: string
    coverMediaId: number | null
  }[],
  removes: { id: number; doctorId: number }[] = [],
): Promise<BookSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("doctors")
    if (!auth) return { ok: false, message: DENIED }
    const parsedCovers = parseBookCovers(covers)
    if (!parsedCovers.ok) return parsedCovers
    const parsedCreates = parseNewBooks(creates)
    if (!parsedCreates.ok) return parsedCreates
    const parsedRemoves = parseBookRemovals(removes)
    if (!parsedRemoves.ok) return parsedRemoves
    const { payload, user } = auth
    return await withTransaction<BookSaveResult>(
      auth.payload,
      async (req) => {
        const mediaIds = [
          ...parsedCovers.value.map(({ coverMediaId }) => coverMediaId),
          ...parsedCreates.value.flatMap(({ coverMediaId }) =>
            coverMediaId === undefined ? [] : [coverMediaId],
          ),
        ]
        if (!(await allMediaExist(payload, mediaIds, req)))
          return { ok: false, message: MISSING_PHOTO }
        const options = { depth: 0, overrideAccess: false, user, req } as const
        for (const { id, coverMediaId } of parsedCovers.value) {
          await payload.update({
            collection: "books",
            id,
            data: { cover: coverMediaId },
            ...options,
          })
        }
        // 지우기는 책마다 DB 의 지금 번역자 목록을 다시 읽어 정한다. 두 원장이 같은 책을 모두 지우면
        // 앞의 것이 번역자에서 빼고, 뒤의 것이 남은 한 명이라 책을 지운다
        for (const { id, doctorId } of parsedRemoves.value) {
          const found = await payload.find({
            collection: "books",
            where: { id: { equals: id } },
            limit: 1,
            depth: 0,
            select: { translators: true },
            req,
          })
          const doc = found.docs[0]
          // 다른 곳에서 이미 지운 책은 바라던 결과라 넘어간다
          if (!doc) continue
          const translatorIds = (
            Array.isArray(doc.translators) ? doc.translators : []
          ).map((translator) =>
            typeof translator === "number" ? translator : Number(translator.id),
          )
          const plan = planBookRemoval(translatorIds, doctorId)
          if (plan.kind === "delete") {
            await payload.delete({ collection: "books", id, ...options })
          } else if (plan.kind === "unlink") {
            await payload.update({
              collection: "books",
              id,
              data: { translators: plan.translatorIds },
              ...options,
            })
          }
        }
        if (parsedCreates.value.length === 0) return { ok: true, created: [] }
        // 새 책의 번역자는 원장이어야 한다(그 사이 지워졌거나 상담진 id 면 거부)
        const doctorIds = [
          ...new Set(parsedCreates.value.map(({ doctorId }) => doctorId)),
        ]
        const { totalDocs } = await payload.count({
          collection: "staff-members",
          where: {
            and: [{ id: { in: doctorIds } }, { kind: { equals: "doctor" } }],
          },
          req,
        })
        if (totalDocs !== doctorIds.length)
          return {
            ok: false,
            message:
              "역서를 추가할 원장을 찾을 수 없습니다. 화면을 새로 고친 뒤 다시 저장해 주세요.",
          }
        const last = await payload.find({
          collection: "books",
          sort: "-order",
          limit: 1,
          depth: 0,
          select: { order: true },
          req,
        })
        let order = Number(last.docs[0]?.order ?? 0)
        const created: { tempId: number; id: number }[] = []
        for (const {
          tempId,
          doctorId,
          title,
          coverMediaId,
        } of parsedCreates.value) {
          order += 1
          const doc = await payload.create({
            collection: "books",
            data: {
              title,
              cover: coverMediaId ?? null,
              translators: [doctorId],
              status: "published",
              order,
            },
            ...options,
          })
          created.push({ tempId, id: Number(doc.id) })
        }
        return { ok: true, created }
      },
      { user: auth.user },
    )
  } catch (error) {
    logActionError(auth?.payload, "역서 저장", error)
    return { ok: false, message: FAILED }
  }
}
