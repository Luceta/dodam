import type { CareerCategory, FacilityZone } from "@/lib/content/types"

import {
  counselorCareerGroups,
  facilityZoneLabels,
  workdays,
  type CounselorCareerCategory,
  type Workday,
} from "./content-types"

// 2차 콘텐츠 관리 저장(content-actions.ts)의 입력 검증(Task 024-1). DB 를 보지 않는 순수 함수라 단위 테스트로 확인한다.
// Server Action 은 브라우저가 아무 값이나 보낼 수 있으므로 타입을 믿지 않고 unknown 으로 받아 하나씩 본다.
// 결과는 { ok: true, value } 또는 { ok: false, message }. 오류 문구는 직원이 읽는 한국어다(몇 번째 줄인지 함께 적는다).
// DB 로만 알 수 있는 것(사진이 있는지, 원장 문서인지, 질문 id 가 있는지)은 content-actions.ts 가 본다.

export type Parsed<T> = { ok: true; value: T } | { ok: false; message: string }

const fail = (message: string): { ok: false; message: string } => ({
  ok: false,
  message,
})

/** 문서·사진 id: 양의 정수 */
export function isDocId(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0
}

/** 앞뒤 공백을 지운 문자열. 문자열이 아니면 null */
function trimmed(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === "object" && !Array.isArray(value)
}

const zoneValues: readonly FacilityZone[] = facilityZoneLabels.map(
  ({ zone }) => zone,
)
const scheduleStatuses = ["open", "morningOnly", "closed"] as const
type ScheduleStatus = (typeof scheduleStatuses)[number]
const counselorCategories: readonly CounselorCareerCategory[] =
  counselorCareerGroups.map(({ category }) => category)

const includes = <T extends string>(values: readonly T[], value: unknown) =>
  (values as readonly unknown[]).includes(value)

/** 같은 문서 id 가 두 번 있으면 그 id */
function duplicateId(ids: readonly number[]): number | undefined {
  const seen = new Set<number>()
  for (const id of ids) {
    if (seen.has(id)) return id
    seen.add(id)
  }
  return undefined
}

// ---------------------------------------------------------------------------
// 내부시설: 사진 목록 통째로. 목록 순서가 공개 화면의 구역 안 순서다
// ---------------------------------------------------------------------------

export type FacilityItemInput = {
  mediaId: number
  caption: string
  zone: FacilityZone
}

/**
 * 캡션은 facility-gallery 스키마에서 필수라 비우면 거부한다(사진 추가 입력 창도 캡션을 필수로 받는다, Task 024-2).
 * 사진 장수 제한은 없다(사용자 확정 2026-11-14). 0장도 된다(그 구역은 공개 화면에서 숨겨진다)
 */
export function parseFacilityItems(
  input: unknown,
): Parsed<FacilityItemInput[]> {
  if (!Array.isArray(input)) return fail("사진 목록을 읽지 못했습니다.")
  const items: FacilityItemInput[] = []
  for (const [index, raw] of input.entries()) {
    const at = `${index + 1}번째 사진`
    if (!isRecord(raw)) return fail(`${at}을 읽지 못했습니다.`)
    if (!isDocId(raw.mediaId)) return fail(`${at}: 사진을 다시 골라 주세요.`)
    if (!includes(zoneValues, raw.zone))
      return fail(`${at}: 구역을 알 수 없습니다.`)
    const caption = trimmed(raw.caption)
    if (!caption) return fail(`${at}: 캡션을 입력해 주세요.`)
    items.push({
      mediaId: raw.mediaId,
      caption,
      zone: raw.zone as FacilityZone,
    })
  }
  return { ok: true, value: items }
}

// ---------------------------------------------------------------------------
// 의료진: 원장별 사진·진료 요일(월~토 하나씩)
// ---------------------------------------------------------------------------

export type DoctorInput = {
  id: number
  photoMediaId: number
  weeklySchedule: { day: Workday; status: ScheduleStatus }[]
}

/** 진료 요일은 월~토가 한 번씩 모두 있어야 한다. 저장은 월→토 순서로 한다 */
export function parseDoctors(input: unknown): Parsed<DoctorInput[]> {
  if (!Array.isArray(input) || input.length === 0)
    return fail("저장할 원장 정보가 없습니다.")
  const doctors: DoctorInput[] = []
  for (const [index, raw] of input.entries()) {
    const at = `${index + 1}번째 원장`
    if (!isRecord(raw) || !isDocId(raw.id))
      return fail(`${at} 정보를 읽지 못했습니다.`)
    if (!isDocId(raw.photoMediaId)) return fail(`${at}: 사진을 골라 주세요.`)
    if (!Array.isArray(raw.weeklySchedule))
      return fail(`${at}: 진료 요일을 읽지 못했습니다.`)
    const statusByDay = new Map<Workday, ScheduleStatus>()
    for (const entry of raw.weeklySchedule) {
      if (
        !isRecord(entry) ||
        !includes(workdays, entry.day) ||
        !includes(scheduleStatuses, entry.status)
      )
        return fail(`${at}: 진료 요일 값이 올바르지 않습니다.`)
      const day = entry.day as Workday
      if (statusByDay.has(day))
        return fail(`${at}: 같은 요일이 두 번 있습니다.`)
      statusByDay.set(day, entry.status as ScheduleStatus)
    }
    if (statusByDay.size !== workdays.length)
      return fail(`${at}: 월~토 진료 요일을 모두 정해 주세요.`)
    doctors.push({
      id: raw.id,
      photoMediaId: raw.photoMediaId,
      weeklySchedule: workdays.map((day) => ({
        day,
        status: statusByDay.get(day)!,
      })),
    })
  }
  const duplicate = duplicateId(doctors.map(({ id }) => id))
  if (duplicate !== undefined) return fail("같은 원장이 두 번 있습니다.")
  return { ok: true, value: doctors }
}

// ---------------------------------------------------------------------------
// 상담진: 사진·상담 요일·약력(자격·경력)
// ---------------------------------------------------------------------------

export type CounselorInput = {
  id: number
  photoMediaId: number
  counselingDays: Workday[]
  careers: { category: CounselorCareerCategory; content: string }[]
}

/**
 * 상담 요일은 켠 요일만 보낸다. 중복은 하나로 합치고 월→토 순서로 저장한다(0개면 상담 요일 문구·표에서 빠진다).
 * 약력 줄은 앞뒤 공백을 지우고, 비어 있는 줄은 저장하지 않고 뺀다("+ 줄 추가" 후 비워 둔 줄).
 * 약력 구분은 상담진 화면이 고치는 자격·경력만 받는다
 */
export function parseCounselors(input: unknown): Parsed<CounselorInput[]> {
  if (!Array.isArray(input) || input.length === 0)
    return fail("저장할 상담진 정보가 없습니다.")
  const counselors: CounselorInput[] = []
  for (const [index, raw] of input.entries()) {
    const at = `${index + 1}번째 상담진`
    if (!isRecord(raw) || !isDocId(raw.id))
      return fail(`${at} 정보를 읽지 못했습니다.`)
    if (!isDocId(raw.photoMediaId)) return fail(`${at}: 사진을 골라 주세요.`)
    if (
      !Array.isArray(raw.counselingDays) ||
      !raw.counselingDays.every((day) => includes(workdays, day))
    )
      return fail(`${at}: 상담 요일 값이 올바르지 않습니다.`)
    const onDays = new Set(raw.counselingDays as Workday[])
    if (!Array.isArray(raw.careers))
      return fail(`${at}: 약력을 읽지 못했습니다.`)
    const careers: CounselorInput["careers"] = []
    for (const career of raw.careers) {
      if (!isRecord(career) || !includes(counselorCategories, career.category))
        return fail(`${at}: 약력 구분이 올바르지 않습니다.`)
      const content = trimmed(career.content)
      if (content === null) return fail(`${at}: 약력 줄을 읽지 못했습니다.`)
      if (content === "") continue
      careers.push({
        category: career.category as CounselorCareerCategory,
        content,
      })
    }
    counselors.push({
      id: raw.id,
      photoMediaId: raw.photoMediaId,
      counselingDays: workdays.filter((day) => onDays.has(day)),
      careers,
    })
  }
  const duplicate = duplicateId(counselors.map(({ id }) => id))
  if (duplicate !== undefined) return fail("같은 상담진이 두 번 있습니다.")
  return { ok: true, value: counselors }
}

/**
 * 저장할 약력 목록. 상담진 화면이 고치는 구분(자격·경력)은 화면 값으로 바꾸고,
 * 화면에 없는 구분(학력·수련, 수상·논문) 줄은 원래 값 그대로 뒤에 둔다(공개 화면은 구분별로 묶어 그린다)
 */
export function mergeCounselorCareers(
  existing: readonly { category: CareerCategory; content: string }[],
  edited: readonly { category: CounselorCareerCategory; content: string }[],
): { category: CareerCategory; content: string }[] {
  const ordered = counselorCategories.flatMap((category) =>
    edited.filter((career) => career.category === category),
  )
  const kept = existing.filter(
    (career) => !includes(counselorCategories, career.category),
  )
  return [
    ...ordered,
    ...kept.map(({ category, content }) => ({ category, content })),
  ]
}

// ---------------------------------------------------------------------------
// 자주 묻는 질문: 목록 통째로. 목록 순서가 표시 순서다
// ---------------------------------------------------------------------------

export type FaqItemInput = {
  /** 이미 있는 질문이면 faqs 문서 id, 새 질문이면 없음 */
  id?: number
  question: string
  answer: string
}

export function parseFaqItems(input: unknown): Parsed<FaqItemInput[]> {
  if (!Array.isArray(input)) return fail("질문 목록을 읽지 못했습니다.")
  const items: FaqItemInput[] = []
  for (const [index, raw] of input.entries()) {
    const at = `${index + 1}번째 질문`
    if (!isRecord(raw)) return fail(`${at}을 읽지 못했습니다.`)
    if (raw.id != null && !isDocId(raw.id))
      return fail(`${at}을 읽지 못했습니다.`)
    const question = trimmed(raw.question)
    const answer = trimmed(raw.answer)
    if (!question) return fail(`${at}: 질문을 입력해 주세요.`)
    if (!answer) return fail(`${at}: 답을 입력해 주세요.`)
    items.push(
      raw.id == null
        ? { question, answer }
        : { id: raw.id as number, question, answer },
    )
  }
  const duplicate = duplicateId(
    items.flatMap(({ id }) => (id === undefined ? [] : [id])),
  )
  if (duplicate !== undefined) return fail("같은 질문이 두 번 있습니다.")
  return { ok: true, value: items }
}

export type FaqSavePlan = {
  creates: { question: string; answer: string; order: number }[]
  updates: { id: number; question: string; answer: string; order: number }[]
  deletes: number[]
}

/**
 * 지금 DB 의 질문 id 와 화면 목록을 대조해 만들기·고치기·지우기로 나눈다. 순서(order)는 목록 순서 1, 2, 3…
 * 화면 목록에 DB 에 없는 id 가 있으면(다른 사람이 먼저 지운 질문 등) 거부한다
 */
export function planFaqSave(
  existingIds: readonly number[],
  items: readonly FaqItemInput[],
): Parsed<FaqSavePlan> {
  const existing = new Set(existingIds)
  const plan: FaqSavePlan = { creates: [], updates: [], deletes: [] }
  for (const [index, item] of items.entries()) {
    const order = index + 1
    if (item.id === undefined) {
      plan.creates.push({ question: item.question, answer: item.answer, order })
    } else if (existing.has(item.id)) {
      plan.updates.push({
        id: item.id,
        question: item.question,
        answer: item.answer,
        order,
      })
    } else {
      return fail(
        `${order}번째 질문은 이미 지워졌습니다. 화면을 새로 고친 뒤 다시 저장해 주세요.`,
      )
    }
  }
  const kept = new Set(plan.updates.map(({ id }) => id))
  plan.deletes = existingIds.filter((id) => !kept.has(id))
  return { ok: true, value: plan }
}
