"use server"

import { headers } from "next/headers"
import type { Payload, PayloadRequest } from "payload"

import { getContentPayload } from "@/lib/content/payload-client"
import type { CareerCategory } from "@/lib/content/types"

import {
  mergeCounselorCareers,
  parseCounselors,
  parseDoctors,
  parseFacilityItems,
  parseFaqItems,
  planFaqSave,
} from "./content-input"
import { canUseContentScreen, type ContentScreen } from "./content-roles"

// 2차 콘텐츠 관리 화면의 저장 Server Action(Task 024-1). 화면 동작(Task 024-2)이 저장 버튼에서 부른다.
// 흐름은 1차 actions.ts 와 같다: 로그인·isActive·역할 재검사 → 입력 검증(content-input.ts) → Local API 저장 → 결과 반환.
// - Server Action 은 화면을 거치지 않고 직접 POST 로도 불릴 수 있어 함수마다 권한을 다시 본다.
// - 저장은 로그인한 사람의 권한으로 한다(overrideAccess: false + user). 컬렉션·Global 접근 규칙이 한 번 더 막는다.
// - 예외를 화면에 던지지 않고 { ok: false, message } 로 돌려준다. 문구는 한국어, 입력값·내부 오류는 담지 않는다.
// - 캐시 만료는 컬렉션·Global 의 저장 훅(src/lib/content/revalidate.ts)이 한다. Local API 저장도 같은 훅을 탄다.
// - 문서 여러 건을 고치는 저장(의료진·상담진·자주 묻는 질문)은 한 트랜잭션으로 묶어, 중간에 실패하면 모두 되돌린다.
// - 사진 파일은 여기로 받지 않는다. 브라우저가 /api/media(또는 Blob 직접 업로드)로 먼저 올리고 media id 만 넘긴다.

export type ContentSaveResult = { ok: true } | { ok: false; message: string }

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
 * 트랜잭션 하나로 묶어 실행한다. fn 이 { ok: false } 를 돌려주거나 던지면 되돌리고, 아니면 커밋한다.
 * Local API 에 같은 req(transactionID)를 넘기면 Payload 는 자기 트랜잭션을 따로 열지 않고 이 트랜잭션에 쓴다.
 * 저장 하나가 실패하면 Payload 가 그 자리에서 트랜잭션을 되돌린다(killTransaction). 여기서 다시 되돌려도 무해하다.
 */
async function inTransaction<R extends ContentSaveResult>(
  auth: Auth,
  fn: (
    req: Partial<PayloadRequest>,
  ) => Promise<R | { ok: false; message: string }>,
): Promise<R | { ok: false; message: string }> {
  const { payload, user } = auth
  const transactionID = await payload.db.beginTransaction().catch(() => null)
  // 트랜잭션을 열 수 없으면 반쯤 저장될 수 있으므로 저장하지 않는다
  if (transactionID == null) return { ok: false, message: FAILED }
  const req: Partial<PayloadRequest> = { transactionID, user }
  try {
    const result = await fn(req)
    if (result.ok) await payload.db.commitTransaction(transactionID)
    else await payload.db.rollbackTransaction(transactionID)
    return result
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID).catch(() => {})
    throw error
  }
}

function logFailure(
  payload: Payload | undefined,
  what: string,
  error: unknown,
) {
  // 입력값은 남기지 않는다(오류 종류만)
  payload?.logger.error(
    `${what} 저장 실패: ${error instanceof Error ? error.name : "알 수 없는 오류"}`,
  )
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

/** 고칠 문서가 모두 있고 구분(kind)이 맞는지. 맞으면 문서별 지금 약력을 돌려준다 */
async function readStaffKinds(
  payload: Payload,
  ids: readonly number[],
  kind: "doctor" | "counselor",
  req: Partial<PayloadRequest>,
) {
  const { docs } = await payload.find({
    collection: "staff-members",
    where: { id: { in: [...ids] } },
    depth: 0,
    pagination: false,
    select: { kind: true, careers: true },
    req,
  })
  // select 로 고른 칸만 오므로 필요한 꼴로 맞춘다
  const rows = docs as unknown as {
    id: number
    kind?: string
    careers?: { category: string; content: string }[] | null
  }[]
  const byId = new Map(
    rows.map((doc) => [
      Number(doc.id),
      {
        kind: doc.kind,
        careers: (doc.careers ?? []).map(({ category, content }) => ({
          category: category as CareerCategory,
          content,
        })),
      },
    ]),
  )
  const allMatch = ids.every((id) => byId.get(id)?.kind === kind)
  return allMatch ? byId : null
}

/** 원장별 사진·진료 요일(월~토)을 한 번에 저장한다. 원장이 아닌 문서 id 가 섞이면 아무것도 저장하지 않는다 */
export async function saveDoctors(
  doctors: {
    id: number
    photoMediaId: number
    weeklySchedule: { day: string; status: string }[]
  }[],
): Promise<ContentSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("doctors")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseDoctors(doctors)
    if (!parsed.ok) return parsed
    const { payload, user } = auth
    return await inTransaction(auth, async (req) => {
      const ids = parsed.value.map(({ id }) => id)
      if (!(await readStaffKinds(payload, ids, "doctor", req)))
        return { ok: false, message: "원장이 아닌 정보가 섞여 있습니다." }
      if (
        !(await allMediaExist(
          payload,
          parsed.value.map(({ photoMediaId }) => photoMediaId),
          req,
        ))
      )
        return { ok: false, message: MISSING_PHOTO }
      for (const doctor of parsed.value) {
        await payload.update({
          collection: "staff-members",
          id: doctor.id,
          data: {
            photo: doctor.photoMediaId,
            weeklySchedule: doctor.weeklySchedule,
          },
          depth: 0,
          overrideAccess: false,
          user,
          req,
        })
      }
      return { ok: true }
    })
  } catch (error) {
    logFailure(auth?.payload, "의료진", error)
    return { ok: false, message: FAILED }
  }
}

/**
 * 상담진별 사진·상담 요일(월~토)·약력(자격·경력)을 한 번에 저장한다. 상담진이 아닌 문서 id 가 섞이면 아무것도 저장하지 않는다.
 * 약력의 빈 줄은 빼고 저장한다. 화면에 없는 약력 구분(학력·수련, 수상·논문) 줄은 그대로 둔다
 */
export async function saveCounselors(
  counselors: {
    id: number
    photoMediaId: number
    counselingDays: string[]
    careers: { category: string; content: string }[]
  }[],
): Promise<ContentSaveResult> {
  let auth: Auth | null = null
  try {
    auth = await requireScreen("counselors")
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseCounselors(counselors)
    if (!parsed.ok) return parsed
    const { payload, user } = auth
    return await inTransaction(auth, async (req) => {
      const ids = parsed.value.map(({ id }) => id)
      const current = await readStaffKinds(payload, ids, "counselor", req)
      if (!current)
        return { ok: false, message: "상담진이 아닌 정보가 섞여 있습니다." }
      if (
        !(await allMediaExist(
          payload,
          parsed.value.map(({ photoMediaId }) => photoMediaId),
          req,
        ))
      )
        return { ok: false, message: MISSING_PHOTO }
      for (const counselor of parsed.value) {
        const existing = current.get(counselor.id)?.careers ?? []
        await payload.update({
          collection: "staff-members",
          id: counselor.id,
          data: {
            photo: counselor.photoMediaId,
            counselingDays: counselor.counselingDays,
            careers: mergeCounselorCareers(existing, counselor.careers),
          },
          depth: 0,
          overrideAccess: false,
          user,
          req,
        })
      }
      return { ok: true }
    })
  } catch (error) {
    logFailure(auth?.payload, "상담진", error)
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
