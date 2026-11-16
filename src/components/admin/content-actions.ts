"use server"

import { headers } from "next/headers"
import type { Payload, PayloadRequest } from "payload"

import { logActionError } from "@/lib/action-log"
import { getContentPayload } from "@/lib/content/payload-client"
import { withTransaction } from "@/lib/db-transaction"
import type { CareerCategory } from "@/lib/content/types"

import {
  checkDoctorRooms,
  mergeCounselorCareers,
  parseCounselors,
  parseDoctors,
  parseFacilityItems,
  parseFaqItems,
  parseProgramItems,
  planFaqSave,
  planStaffSave,
} from "./content-input"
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

/** 화면이 아는 id 목록. 누구나 부를 수 있는 입구라 정수만 남긴다(빈 목록이면 DB 에 있는 모든 id 가 "모르는 것"이라 거절 쪽으로 기운다) */
function parseKnownIds(input: unknown): number[] {
  return Array.isArray(input)
    ? input.filter((id): id is number => Number.isInteger(id))
    : []
}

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

/**
 * 트랜잭션 하나로 묶어 실행한다(lib/db-transaction.ts). fn 이 { ok: false } 를 돌려주거나 던지면 되돌리고, 아니면 커밋한다.
 * 로그인한 사용자를 req 에 함께 넘겨 컬렉션 접근 규칙이 한 번 더 검사한다. 트랜잭션을 열 수 없으면 던져(반쯤 저장되지 않게) 바깥 catch 가 받는다
 */
function inTransaction<R extends ContentSaveResult>(
  auth: Auth,
  fn: (
    req: Partial<PayloadRequest>,
  ) => Promise<R | { ok: false; message: string }>,
): Promise<R | { ok: false; message: string }> {
  return withTransaction(auth.payload, fn, { user: auth.user })
}

function logFailure(
  payload: Payload | undefined,
  what: string,
  error: unknown,
) {
  logActionError(payload, `${what} 저장`, error)
}

// ---------------------------------------------------------------------------
// 내부시설
// ---------------------------------------------------------------------------

/** 내부시설 사진 목록을 통째로 저장한다. 목록 순서가 구역 안 표시 순서다 */
export async function saveFacilityGallery(
  items: { mediaId: number; caption: string; zone: string }[],
): Promise<ContentSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("facilities")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseFacilityItems(items)
    if (!parsed.ok) return parsed
    const { payload, user } = auth
    if (
      !(await allMediaExist(
        payload,
        parsed.value.map(({ mediaId }) => mediaId),
      ))
    )
      return { ok: false, message: MISSING_PHOTO }
    // Global 한 건 저장이라 Payload 가 스스로 트랜잭션 하나로 처리한다
    await payload.updateGlobal({
      slug: "facility-gallery",
      data: {
        items: parsed.value.map(({ mediaId, caption, zone }) => ({
          photo: mediaId,
          caption,
          zone,
        })),
      },
      depth: 0,
      overrideAccess: false,
      user,
    })
    return { ok: true }
  } catch (error) {
    logFailure(auth?.payload, "내부시설", error)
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
 * 원장 목록을 통째로 저장한다(이름·사진·진료 요일). 지금 DB 의 원장과 대조해
 * 목록에서 빠진 원장은 지우고(완전 삭제, 사용자 결정 2026-11-14), id 없는 줄은 새 원장으로 만든다.
 * 진료실은 1·2·3 고정이라 기존 원장의 진료실은 바꾸지 않고, 새 원장은 비어 있는 진료실에 넣는다.
 * 원장의 표시 순서는 진료실 번호와 같다(지우고 새로 넣어도 같은 자리에 보인다).
 * 지운 원장의 번역서 연결은 함께 빠진다(books 관계 ON DELETE CASCADE). 사진 media 문서는 지우지 않는다
 */
export async function saveDoctors(
  doctors: DoctorSaveRow[],
  /** 화면을 열 때(와 그 뒤 저장으로 생긴) 원장 id. 여기 없는 원장이 DB 에 있으면 다른 관리자가 추가한 것이라 저장하지 않는다 */
  knownIds: number[],
): Promise<StaffSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("doctors")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseDoctors(doctors)
    if (!parsed.ok) return parsed
    const { payload, user } = auth
    return await inTransaction<StaffSaveResult>(auth, async (req) => {
      const current = await readStaffOfKind(payload, "doctor", req)
      const plan = planStaffSave(
        [...current.keys()],
        parsed.value,
        "원장",
        parseKnownIds(knownIds),
      )
      if (!plan.ok) return plan
      const { creates, updates, deletes } = plan.value
      const roomProblem = checkDoctorRooms(
        updates.map(({ id }) => current.get(id)?.roomNumber ?? null),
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
        await payload.update({
          collection: "staff-members",
          id: doctor.id,
          data: {
            name: doctor.name,
            photo: doctor.photoMediaId,
            weeklySchedule: doctor.weeklySchedule,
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
            summary: doctor.summary ?? "",
            careers: [],
            weeklySchedule: doctor.weeklySchedule,
            order: room,
            isVisible: true,
          },
          ...options,
        })
        createdIds.push(Number(created.id))
      }
      return { ok: true, createdIds }
    })
  } catch (error) {
    logFailure(auth?.payload, "의료진", error)
    return { ok: false, message: FAILED }
  }
}

/**
 * 상담진 목록을 통째로 저장한다(이름·사진·상담 요일·약력). 지금 DB 의 상담진과 대조해
 * 목록에서 빠진 상담진은 지우고(완전 삭제), id 없는 줄은 새 상담진으로 만들어 맨 뒤에 둔다.
 * 약력의 빈 줄은 빼고 저장한다. 화면에 없는 약력 구분(학력·수련, 수상·논문) 줄은 그대로 둔다
 */
export async function saveCounselors(
  counselors: CounselorSaveRow[],
  knownIds: number[],
): Promise<StaffSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("counselors")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseCounselors(counselors)
    if (!parsed.ok) return parsed
    const { payload, user } = auth
    return await inTransaction<StaffSaveResult>(auth, async (req) => {
      const current = await readStaffOfKind(payload, "counselor", req)
      const plan = planStaffSave(
        [...current.keys()],
        parsed.value,
        "상담진",
        parseKnownIds(knownIds),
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
    })
  } catch (error) {
    logFailure(auth?.payload, "상담진", error)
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
    return await inTransaction(auth, async (req) => {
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
    })
  } catch (error) {
    logFailure(auth?.payload, "치료 프로그램", error)
    return { ok: false, message: FAILED }
  }
}

// ---------------------------------------------------------------------------
// 자주 묻는 질문
// ---------------------------------------------------------------------------

/**
 * 질문 목록을 통째로 저장한다. 지금 DB 와 대조해 새 질문은 만들고, 있는 질문은 고치고, 목록에서 빠진 질문은 지운다.
 * 표시 순서는 목록 순서(1, 2, 3…)다. 질문·답이 비면 거부한다. id 없는 줄이 새 질문이다.
 * 성공하면 저장된 목록을 돌려준다. 화면은 이 값으로 새 질문에 id 를 붙여, 바로 다시 저장해도 질문이 또 만들어지지 않게 한다
 */
export async function saveFaqs(
  faqs: { id?: number | null; question: string; answer: string }[],
  knownIds: number[],
): Promise<FaqSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("faq")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseFaqItems(faqs)
    if (!parsed.ok) return parsed
    const { payload, user } = auth
    return await inTransaction<FaqSaveResult>(auth, async (req) => {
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
        parseKnownIds(knownIds),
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
    })
  } catch (error) {
    logFailure(auth?.payload, "자주 묻는 질문", error)
    return { ok: false, message: FAILED }
  }
}
