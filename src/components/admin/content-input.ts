import type { CareerCategory } from "@/lib/content/types"

import {
  counselorCareerGroups,
  doctorCareerGroups,
  FACILITY_CAPTION_MAX,
  FACILITY_NAME_MAX,
  workdays,
  type CounselorCareerCategory,
  type DoctorCareerCategory,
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

/** 화면이 넘긴 id 목록(지운 항목). 누구나 부를 수 있는 입구라 문서 id(양의 정수)만 남긴다 */
export function parseDocIds(input: unknown): number[] {
  return Array.isArray(input) ? input.filter(isDocId) : []
}

/** 앞뒤 공백을 지운 문자열. 문자열이 아니면 null */
function trimmed(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === "object" && !Array.isArray(value)
}

const scheduleStatuses = [
  "open",
  "morningOnly",
  "afternoonOnly",
  "closed",
] as const
type ScheduleStatus = (typeof scheduleStatuses)[number]
const counselorCategories: readonly CounselorCareerCategory[] =
  counselorCareerGroups.map(({ category }) => category)
const doctorCategories: readonly DoctorCareerCategory[] =
  doctorCareerGroups.map(({ category }) => category)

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
// 내부시설: 시설 목록 통째로. 시설 순서가 공개 화면의 탭 순서, 시설 안 사진 순서가 사진 순서다
// (사용자 승인 2026-12-23: 시설 추가·삭제·이름 고치기. 순서 바꾸기는 없다)
// ---------------------------------------------------------------------------

export type FacilityPhotoInput = {
  mediaId: number
  caption: string
}

export type FacilityZoneInput = {
  name: string
  photos: FacilityPhotoInput[]
}

export const facilityNameRequiredMessage = "시설 이름을 입력해 주세요."
export const facilityNameTooLongMessage = `시설 이름은 ${FACILITY_NAME_MAX}자까지 쓸 수 있습니다.`
export const facilityCaptionTooLongMessage = `캡션은 ${FACILITY_CAPTION_MAX}자까지 쓸 수 있습니다.`
export const facilityNameDuplicateMessage = "같은 이름의 시설이 이미 있습니다."

/**
 * 시설 이름 검사. 이름 목록(다듬기 전)을 받아 같은 자리에 문제 문구(없으면 undefined)를 돌려준다.
 * 관리 화면(저장 전 칸 아래 오류)과 저장 Server Action 이 같이 쓴다.
 * - 앞뒤 공백을 지운 값으로 본다. 비면 안 된다(Global 스키마에서 필수)
 * - FACILITY_NAME_MAX 자까지(공개 화면 탭 한 줄)
 * - 같은 이름은 두 번 둘 수 없다(공개 화면에 같은 탭이 둘 생겨 헷갈린다). 뒤에 나온 시설에 문구를 단다
 */
export function checkFacilityZoneNames(
  names: readonly string[],
): (string | undefined)[] {
  const trimmedNames = names.map((name) => name.trim())
  return trimmedNames.map((name, index) => {
    if (!name) return facilityNameRequiredMessage
    if (name.length > FACILITY_NAME_MAX) return facilityNameTooLongMessage
    if (trimmedNames.indexOf(name) < index) return facilityNameDuplicateMessage
    return undefined
  })
}

/**
 * 시설 이름은 checkFacilityZoneNames 로 보고 다듬은 값을 저장한다. 시설 수 제한은 없고 0개도 된다(공개 화면이 갤러리를 그리지 않는다).
 * 캡션은 필수가 아니다(사용자 승인 2026-12-23). 앞뒤 공백을 다듬고, FACILITY_CAPTION_MAX 자를 넘으면 거부한다(화면 칸은 그만큼만 받는다).
 * 사진 장수 제한은 없다(사용자 확정 2026-11-14). 0장도 된다(그 시설은 공개 화면에서 숨겨진다)
 */
export function parseFacilityZones(
  input: unknown,
): Parsed<FacilityZoneInput[]> {
  if (!Array.isArray(input)) return fail("시설 목록을 읽지 못했습니다.")
  const zones: FacilityZoneInput[] = []
  for (const [index, raw] of input.entries()) {
    const at = `${index + 1}번째 시설`
    if (!isRecord(raw)) return fail(`${at}을 읽지 못했습니다.`)
    if (typeof raw.name !== "string")
      return fail(`${at}: ${facilityNameRequiredMessage}`)
    if (!Array.isArray(raw.photos))
      return fail(`${at}: 사진 목록을 읽지 못했습니다.`)
    const photos: FacilityPhotoInput[] = []
    for (const [photoIndex, photo] of raw.photos.entries()) {
      const photoAt = `${at}의 ${photoIndex + 1}번째 사진`
      if (!isRecord(photo)) return fail(`${photoAt}을 읽지 못했습니다.`)
      if (!isDocId(photo.mediaId))
        return fail(`${photoAt}: 사진을 다시 골라 주세요.`)
      // 캡션은 비워도 된다. 글자가 아닌 값(없음 포함)도 빈 캡션으로 본다
      const caption = trimmed(photo.caption) ?? ""
      if (caption.length > FACILITY_CAPTION_MAX)
        return fail(`${photoAt}: ${facilityCaptionTooLongMessage}`)
      photos.push({ mediaId: photo.mediaId, caption })
    }
    zones.push({ name: raw.name.trim(), photos })
  }
  const problems = checkFacilityZoneNames(zones.map(({ name }) => name))
  const bad = problems.findIndex(Boolean)
  if (bad !== -1) return fail(`${bad + 1}번째 시설: ${problems[bad]}`)
  return { ok: true, value: zones }
}

// ---------------------------------------------------------------------------
// 의료진·상담진 공통: 목록 통째로. id 가 없는 줄이 새 사람이고, 화면에서 × 로 뺀 기존 사람(deletedIds)만 지운다
// (사용자 결정 2026-11-14: 이름 고치기·추가·삭제, 삭제는 완전 삭제)
// ---------------------------------------------------------------------------

/** 기존 사람이면 문서 id, 새 사람이면 undefined. id 칸이 있는데 문서 id 꼴이 아니면 null */
function optionalId(raw: Record<string, unknown>): number | undefined | null {
  if (raw.id == null) return undefined
  return isDocId(raw.id) ? raw.id : null
}

export type StaffSavePlan<T extends { id?: number }> = {
  creates: Omit<T, "id">[]
  updates: (T & { id: number })[]
  deletes: number[]
}

/**
 * 지울 id: 화면이 직접 지웠다고 보낸 id 중 아직 DB 에 있고 목록에 남지 않은 것.
 * "목록에서 빠졌으면 지운다"로 추측하지 않는다(2026-11-16 리뷰). 그래서 다른 관리자가 그 사이 추가한 항목은
 * 이 화면의 목록에 없어도 지워지지 않고, 저장도 거절되지 않는다. 이미 지워진 id 는 건너뛴다
 */
function deletesOf(
  existing: ReadonlySet<number>,
  kept: ReadonlySet<number>,
  deletedIds: readonly number[],
): number[] {
  return [...new Set(deletedIds)].filter(
    (id) => existing.has(id) && !kept.has(id),
  )
}

/**
 * 지금 DB 의 사람 id(같은 구분만)와 화면 목록을 대조해 만들기·고치기로 나누고, 화면이 지운 id(deletedIds)를 지우기로 둔다
 * (planFaqSave 와 같은 규칙). 화면 목록에 DB 에 없는 id 가 있으면(다른 사람이 먼저 지운 경우) 거부한다
 */
export function planStaffSave<T extends { id?: number }>(
  existingIds: readonly number[],
  items: readonly T[],
  noun: string,
  deletedIds: readonly number[],
): Parsed<StaffSavePlan<T>> {
  const existing = new Set(existingIds)
  const plan: StaffSavePlan<T> = { creates: [], updates: [], deletes: [] }
  for (const [index, item] of items.entries()) {
    const { id, ...rest } = item
    if (id === undefined) {
      plan.creates.push(rest)
    } else if (existing.has(id)) {
      plan.updates.push({ ...item, id })
    } else {
      return fail(
        `${index + 1}번째 ${noun}은 이미 지워졌습니다. 화면을 새로 고친 뒤 다시 저장해 주세요.`,
      )
    }
  }
  const kept = new Set(plan.updates.map(({ id }) => id))
  plan.deletes = deletesOf(existing, kept, deletedIds)
  return { ok: true, value: plan }
}

// ---------------------------------------------------------------------------
// 의료진: 원장별 이름·한 줄 약력·사진·진료 요일(월~토 하나씩)·약력 세 칸. 새 원장은 진료실도
// ---------------------------------------------------------------------------

/** 약력 줄 한 줄의 최대 글자 수(잠정, 문서 근거 없음. 2026-12-23) */
export const DOCTOR_CAREER_LINE_MAX = 200
/** 약력 칸(구분) 하나의 최대 줄 수(잠정, 문서 근거 없음. 2026-12-23) */
export const DOCTOR_CAREER_LINES_MAX = 30

export type DoctorInput = {
  /** 기존 원장이면 문서 id. 새 원장이면 없다 */
  id?: number
  name: string
  /** 새 원장만. 1 이상의 정수 */
  roomNumber?: number
  summary: string
  photoMediaId: number
  weeklySchedule: { day: Workday; status: ScheduleStatus }[]
  /** 학력·수련 → 경력 → 학회·자격·연수 순서. 수상·논문은 받지 않는다(저장할 때 DB 값을 그대로 둔다) */
  careers: { category: DoctorCareerCategory; content: string }[]
}

/**
 * 진료 요일은 월~토가 한 번씩 모두 있어야 한다. 저장은 월→토 순서로 한다.
 * 원장은 한 명 이상 남아야 한다(0명이면 의료진 화면·홈 의료진·희망 의사 선택이 모두 빈다).
 * 한 줄 약력은 모든 원장이 필수다(스키마 필수, 기존 원장도 화면에서 고친다. 사용자 승인 2026-12-23).
 * 약력 줄은 앞뒤 공백을 지우고 빈 줄은 뺀 뒤 구분 순서대로 모은다. 한 줄 글자 수·구분별 줄 수에 상한을 둔다.
 * 새 원장의 진료실은 1 이상의 정수다(원장 수는 정해 두지 않는다). 진료실이 겹치는지는 DB 의 기존 원장과 함께 checkDoctorRooms 가 본다
 */
export function parseDoctors(input: unknown): Parsed<DoctorInput[]> {
  if (!Array.isArray(input) || input.length === 0)
    return fail("원장이 한 명 이상 있어야 합니다.")
  const doctors: DoctorInput[] = []
  for (const [index, raw] of input.entries()) {
    const at = `${index + 1}번째 원장`
    if (!isRecord(raw)) return fail(`${at} 정보를 읽지 못했습니다.`)
    const id = optionalId(raw)
    if (id === null) return fail(`${at} 정보를 읽지 못했습니다.`)
    const name = trimmed(raw.name)
    if (!name) return fail(`${at}: 이름을 입력해 주세요.`)
    let roomNumber: number | undefined
    if (id === undefined) {
      const room = raw.roomNumber
      if (typeof room !== "number" || !Number.isInteger(room) || room < 1)
        return fail(`${at}: 진료실을 골라 주세요.`)
      roomNumber = room
    }
    const summary = trimmed(raw.summary)
    if (!summary) return fail(`${at}: 한 줄 약력을 입력해 주세요.`)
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
    const careers = parseDoctorCareers(raw.careers, at)
    if (!careers.ok) return careers
    doctors.push({
      ...(id === undefined ? {} : { id }),
      name,
      ...(roomNumber === undefined ? {} : { roomNumber }),
      summary,
      photoMediaId: raw.photoMediaId,
      weeklySchedule: workdays.map((day) => ({
        day,
        status: statusByDay.get(day)!,
      })),
      careers: careers.value,
    })
  }
  const duplicate = duplicateId(
    doctors.flatMap(({ id }) => (id === undefined ? [] : [id])),
  )
  if (duplicate !== undefined) return fail("같은 원장이 두 번 있습니다.")
  return { ok: true, value: doctors }
}

function parseDoctorCareers(
  input: unknown,
  at: string,
): Parsed<DoctorInput["careers"]> {
  if (!Array.isArray(input)) return fail(`${at}: 약력을 읽지 못했습니다.`)
  const careers: DoctorInput["careers"] = []
  for (const career of input) {
    if (!isRecord(career) || !includes(doctorCategories, career.category))
      return fail(`${at}: 약력 구분이 올바르지 않습니다.`)
    const content = trimmed(career.content)
    if (content === null) return fail(`${at}: 약력 줄을 읽지 못했습니다.`)
    if (content === "") continue
    careers.push({
      category: career.category as DoctorCareerCategory,
      content,
    })
  }
  for (const { category, label } of doctorCareerGroups) {
    const lines = careers.filter((career) => career.category === category)
    if (lines.length > DOCTOR_CAREER_LINES_MAX)
      return fail(
        `${at}: ${label} 칸은 ${DOCTOR_CAREER_LINES_MAX}줄까지 적을 수 있습니다.`,
      )
    if (lines.some(({ content }) => content.length > DOCTOR_CAREER_LINE_MAX))
      return fail(
        `${at}: ${label} 칸은 한 줄에 ${DOCTOR_CAREER_LINE_MAX}자까지 적을 수 있습니다.`,
      )
  }
  // 화면이 보낸 순서와 상관없이 구분 순서(학력·수련 → 경력 → 학회·자격·연수)로 모은다
  return {
    ok: true,
    value: doctorCategories.flatMap((category) =>
      careers.filter((career) => career.category === category),
    ),
  }
}

/**
 * 저장할 원장 약력 목록. 화면의 세 칸(학력·수련, 경력, 학회·자격·연수)은 화면 값으로 바꾸고,
 * 화면에 칸이 없는 수상·논문 줄은 DB 값 그대로 뒤에 둔다(지우지 않는다. 사용자 결정 2026-12-23)
 */
export function mergeDoctorCareers(
  existing: readonly { category: CareerCategory; content: string }[],
  edited: readonly { category: DoctorCareerCategory; content: string }[],
): { category: CareerCategory; content: string }[] {
  return mergeEditedCareers(doctorCategories, existing, edited)
}

/** 화면이 고치는 구분은 화면 값(구분 순서대로), 나머지 구분 줄은 원래 값 그대로 뒤에 둔다 */
function mergeEditedCareers<T extends CareerCategory>(
  categories: readonly T[],
  existing: readonly { category: CareerCategory; content: string }[],
  edited: readonly { category: T; content: string }[],
): { category: CareerCategory; content: string }[] {
  const ordered = categories.flatMap((category) =>
    edited.filter((career) => career.category === category),
  )
  const kept = existing.filter(
    (career) => !includes(categories, career.category),
  )
  return [
    ...ordered.map(({ category, content }) => ({ category, content })),
    ...kept.map(({ category, content }) => ({ category, content })),
  ]
}

/**
 * 저장 뒤에도 남는 기존 원장의 진료실(DB 값). 화면이 지운 원장만 빼고, 화면 목록에 없는 원장(다른 관리자가 그 사이 추가)도 넣는다.
 * 고치는 원장만 넣으면 그런 원장의 진료실이 비어 보여 한 진료실에 원장이 둘 들어간다(2026-11-17 재채점)
 */
export function keptDoctorRooms(
  currentRooms: ReadonlyMap<number, number | null>,
  deletes: readonly number[],
): (number | null)[] {
  const deleted = new Set(deletes)
  return [...currentRooms]
    .filter(([id]) => !deleted.has(id))
    .map(([, room]) => room)
}

/**
 * 저장 뒤 진료실이 겹치지 않는지. 기존 원장의 진료실은 DB 값(화면에서 바꾸지 않는다), 새 원장은 고른 값이다.
 * 한 진료실에 원장은 한 명이다(초진 접수 희망 의사가 진료실 번호로 저장된다)
 */
export function checkDoctorRooms(
  keptRooms: readonly (number | null)[],
  newRooms: readonly number[],
): string | null {
  const seen = new Set<number>()
  for (const room of [...keptRooms, ...newRooms]) {
    if (room == null) continue
    if (seen.has(room))
      return `${room}진료실에 원장이 이미 있습니다. 비어 있는 진료실을 골라 주세요.`
    seen.add(room)
  }
  return null
}

// ---------------------------------------------------------------------------
// 상담진: 사진·상담 요일·약력(자격·경력)
// ---------------------------------------------------------------------------

export type CounselorInput = {
  /** 기존 상담진이면 문서 id. 새 상담진이면 없다 */
  id?: number
  name: string
  /** 새 상담진만. 예: "임상심리사" */
  title?: string
  photoMediaId: number
  counselingDays: Workday[]
  careers: { category: CounselorCareerCategory; content: string }[]
}

/**
 * 상담 요일은 켠 요일만 보낸다. 중복은 하나로 합치고 월→토 순서로 저장한다(0개면 상담 요일 문구·표에서 빠진다).
 * 약력 줄은 앞뒤 공백을 지우고, 비어 있는 줄은 저장하지 않고 뺀다("+ 줄 추가" 후 비워 둔 줄).
 * 약력 구분은 상담진 화면이 고치는 자격·경력만 받는다. 상담진은 모두 지워도 된다(상담진 화면이 빈다)
 */
export function parseCounselors(input: unknown): Parsed<CounselorInput[]> {
  if (!Array.isArray(input)) return fail("상담진 목록을 읽지 못했습니다.")
  const counselors: CounselorInput[] = []
  for (const [index, raw] of input.entries()) {
    const at = `${index + 1}번째 상담진`
    if (!isRecord(raw)) return fail(`${at} 정보를 읽지 못했습니다.`)
    const id = optionalId(raw)
    if (id === null) return fail(`${at} 정보를 읽지 못했습니다.`)
    const name = trimmed(raw.name)
    if (!name) return fail(`${at}: 이름을 입력해 주세요.`)
    let title: string | undefined
    if (id === undefined) {
      title = trimmed(raw.title) ?? ""
      if (!title) return fail(`${at}: 직함을 입력해 주세요.`)
    }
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
      ...(id === undefined ? {} : { id }),
      name,
      ...(title === undefined ? {} : { title }),
      photoMediaId: raw.photoMediaId,
      counselingDays: workdays.filter((day) => onDays.has(day)),
      careers,
    })
  }
  const duplicate = duplicateId(
    counselors.flatMap(({ id }) => (id === undefined ? [] : [id])),
  )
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
  return mergeEditedCareers(counselorCategories, existing, edited)
}

// ---------------------------------------------------------------------------
// 홈 첫 화면: 제목(줄바꿈으로 나눈 최대 3줄)과 설명 한 칸
// ---------------------------------------------------------------------------

export type HomeHeroInput = {
  /** 줄마다 앞뒤 공백을 지우고 빈 줄을 뺀 뒤 "\n" 으로 다시 이은 제목 */
  title: string
  description: string
}

const HOME_TITLE_MAX_LINES = 3

/** 제목·설명은 비우면 거부한다. 제목이 세 줄을 넘으면 첫 화면 모양이 깨져 거부한다 */
export function parseHomeHero(input: unknown): Parsed<HomeHeroInput> {
  if (!isRecord(input)) return fail("홈 첫 화면 내용을 읽지 못했습니다.")
  const title = trimmed(input.title)
  const description = trimmed(input.description)
  if (title == null || description == null)
    return fail("홈 첫 화면 내용을 읽지 못했습니다.")
  const lines = title
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length === 0) return fail("제목을 입력해 주세요.")
  if (lines.length > HOME_TITLE_MAX_LINES)
    return fail("제목은 세 줄까지 쓸 수 있습니다.")
  if (!description) return fail("설명을 입력해 주세요.")
  return { ok: true, value: { title: lines.join("\n"), description } }
}

// ---------------------------------------------------------------------------
// 치료 프로그램: 목록 통째로. 프로그램을 더하거나 빼지 않고 사진·이름·설명·"이런 분께"만 고친다
// ---------------------------------------------------------------------------

export type ProgramItemInput = {
  photoMediaId: number
  name: string
  description: string
  /** 비우면 undefined(공개 화면에 "이런 분께" 줄이 없다) */
  target?: string
}

/**
 * 이름·설명은 treatment-programs 스키마에서 필수라 비우면 거부한다. "이런 분께"는 비워도 된다.
 * 프로그램 수는 지금 DB 와 같아야 한다(관리 화면은 프로그램을 더하거나 빼지 않는다). 수가 다르면
 * 다른 사람이 그 사이 목록을 바꾼 것이라 덮어쓰지 않고 거부한다
 */
export function parseProgramItems(
  input: unknown,
  currentCount: number,
): Parsed<ProgramItemInput[]> {
  if (!Array.isArray(input) || input.length === 0)
    return fail("치료 프로그램 목록을 읽지 못했습니다.")
  if (input.length !== currentCount)
    return fail(
      "치료 프로그램 목록이 바뀌었습니다. 화면을 새로 고친 뒤 다시 저장해 주세요.",
    )
  const items: ProgramItemInput[] = []
  for (const [index, raw] of input.entries()) {
    const at = `${index + 1}번째 프로그램`
    if (!isRecord(raw)) return fail(`${at}을 읽지 못했습니다.`)
    if (!isDocId(raw.photoMediaId)) return fail(`${at}: 사진을 골라 주세요.`)
    const name = trimmed(raw.name)
    if (!name) return fail(`${at}: 이름을 입력해 주세요.`)
    const description = trimmed(raw.description)
    if (!description) return fail(`${at}: 설명을 입력해 주세요.`)
    if (raw.target != null && typeof raw.target !== "string")
      return fail(`${at}을 읽지 못했습니다.`)
    const target = trimmed(raw.target)
    items.push({
      photoMediaId: raw.photoMediaId,
      name,
      description,
      ...(target ? { target } : {}),
    })
  }
  return { ok: true, value: items }
}

// ---------------------------------------------------------------------------
// 홈 사진(banners): 목록 통째로. 목록 순서가 캐러셀 순서다
// ---------------------------------------------------------------------------

export type BannerItemInput = {
  /** 이미 있는 사진이면 banners 문서 id, 새 사진이면 없음 */
  id?: number
  mediaId: number
  /** 사진 설명. 캐러셀 점 버튼의 이름("{설명} 사진 보기")에 쓰인다 */
  locationLabel: string
  isVisible: boolean
}

export function parseBannerItems(input: unknown): Parsed<BannerItemInput[]> {
  if (!Array.isArray(input)) return fail("홈 사진 목록을 읽지 못했습니다.")
  const items: BannerItemInput[] = []
  for (const [index, raw] of input.entries()) {
    const at = `${index + 1}번째 사진`
    if (!isRecord(raw)) return fail(`${at}을 읽지 못했습니다.`)
    if (raw.id != null && !isDocId(raw.id))
      return fail(`${at}을 읽지 못했습니다.`)
    if (!isDocId(raw.mediaId)) return fail(`${at}: 사진을 골라 주세요.`)
    const locationLabel = trimmed(raw.locationLabel)
    if (!locationLabel) return fail(`${at}: 사진 설명을 입력해 주세요.`)
    if (typeof raw.isVisible !== "boolean")
      return fail(`${at}을 읽지 못했습니다.`)
    const item = {
      mediaId: raw.mediaId,
      locationLabel,
      isVisible: raw.isVisible,
    }
    items.push(raw.id == null ? item : { id: raw.id as number, ...item })
  }
  const duplicate = duplicateId(
    items.flatMap(({ id }) => (id === undefined ? [] : [id])),
  )
  if (duplicate !== undefined) return fail("같은 사진 줄이 두 번 있습니다.")
  return { ok: true, value: items }
}

type BannerData = {
  image: number
  locationLabel: string
  isVisible: boolean
  order: number
}

export type BannerSavePlan = {
  creates: BannerData[]
  updates: (BannerData & { id: number })[]
  deletes: number[]
}

/**
 * 지금 DB 의 사진 id 와 화면 목록을 대조해 만들기·고치기·지우기로 나눈다(planFaqSave 와 같은 규칙).
 * 순서(order)는 목록 순서 1, 2, 3… 화면 목록에 DB 에 없는 id 가 있으면 거부한다
 */
export function planBannerSave(
  existingIds: readonly number[],
  items: readonly BannerItemInput[],
  deletedIds: readonly number[],
): Parsed<BannerSavePlan> {
  const existing = new Set(existingIds)
  const plan: BannerSavePlan = { creates: [], updates: [], deletes: [] }
  for (const [
    index,
    { id, mediaId, locationLabel, isVisible },
  ] of items.entries()) {
    const order = index + 1
    const data = { image: mediaId, locationLabel, isVisible, order }
    if (id === undefined) plan.creates.push(data)
    else if (existing.has(id)) plan.updates.push({ id, ...data })
    else
      return fail(
        `${order}번째 사진은 이미 지워졌습니다. 화면을 새로 고친 뒤 다시 저장해 주세요.`,
      )
  }
  const kept = new Set(plan.updates.map(({ id }) => id))
  plan.deletes = deletesOf(existing, kept, deletedIds)
  return { ok: true, value: plan }
}

// ---------------------------------------------------------------------------
// 역서 표지(books): 의료진 화면에서 책마다 표지 사진만 바꾼다
// ---------------------------------------------------------------------------

export type BookCoverInput = { id: number; coverMediaId: number }

/** 책을 더하거나 빼지 않고 표지만 고친다. 표지를 비우는 것은 받지 않는다 */
export function parseBookCovers(input: unknown): Parsed<BookCoverInput[]> {
  if (!Array.isArray(input)) return fail("역서 목록을 읽지 못했습니다.")
  const items: BookCoverInput[] = []
  for (const [index, raw] of input.entries()) {
    const at = `${index + 1}번째 책`
    if (!isRecord(raw) || !isDocId(raw.id))
      return fail(`${at}을 읽지 못했습니다.`)
    if (!isDocId(raw.coverMediaId))
      return fail(`${at}: 표지 사진을 골라 주세요.`)
    items.push({ id: raw.id, coverMediaId: raw.coverMediaId })
  }
  if (duplicateId(items.map(({ id }) => id)) !== undefined)
    return fail("같은 책이 두 번 있습니다.")
  return { ok: true, value: items }
}

export type NewBookInput = {
  /** 화면의 임시 id(음수). 저장 뒤 만든 책 id 와 짝지어 돌려준다 */
  tempId: number
  /** 번역한 원장(staff-members) id */
  doctorId: number
  title: string
  /** 표지. 출간 예정처럼 없을 수 있다 */
  coverMediaId?: number
}

/** 의료진 화면 "+ 역서 추가"로 만든 책. 제목은 필수, 표지는 비워도 된다 */
export function parseNewBooks(input: unknown): Parsed<NewBookInput[]> {
  if (!Array.isArray(input)) return fail("새 역서를 읽지 못했습니다.")
  const items: NewBookInput[] = []
  for (const [index, raw] of input.entries()) {
    const at = `${index + 1}번째 새 역서`
    if (
      !isRecord(raw) ||
      typeof raw.tempId !== "number" ||
      !Number.isInteger(raw.tempId) ||
      raw.tempId >= 0 ||
      !isDocId(raw.doctorId)
    )
      return fail(`${at}을 읽지 못했습니다.`)
    const title = trimmed(raw.title)
    if (!title) return fail(`${at}: 제목을 입력해 주세요.`)
    if (raw.coverMediaId != null && !isDocId(raw.coverMediaId))
      return fail(`${at}을 읽지 못했습니다.`)
    items.push({
      tempId: raw.tempId,
      doctorId: raw.doctorId,
      title,
      ...(raw.coverMediaId != null ? { coverMediaId: raw.coverMediaId } : {}),
    })
  }
  return { ok: true, value: items }
}

export type BookRemovalInput = {
  /** 지울 책(books) id */
  id: number
  /** 그 책을 지운 원장 줄의 원장(staff-members) id */
  doctorId: number
}

/** 의료진 화면에서 원장 줄의 역서 ×로 뺀 책. 같은 책·같은 원장이 두 번 오면 거부한다 */
export function parseBookRemovals(input: unknown): Parsed<BookRemovalInput[]> {
  if (!Array.isArray(input)) return fail("지운 역서를 읽지 못했습니다.")
  const items: BookRemovalInput[] = []
  const seen = new Set<string>()
  for (const [index, raw] of input.entries()) {
    if (!isRecord(raw) || !isDocId(raw.id) || !isDocId(raw.doctorId))
      return fail(`${index + 1}번째 지운 역서를 읽지 못했습니다.`)
    const key = `${raw.id}:${raw.doctorId}`
    if (seen.has(key)) return fail("같은 역서를 두 번 지웠습니다.")
    seen.add(key)
    items.push({ id: raw.id, doctorId: raw.doctorId })
  }
  return { ok: true, value: items }
}

/** 원장 줄에서 역서를 지웠을 때 그 책에 할 일 */
export type BookRemovalPlan =
  | { kind: "delete" }
  | { kind: "unlink"; translatorIds: number[] }
  | { kind: "skip" }

/**
 * 저장할 때 DB 의 지금 번역자 목록을 보고 정한다(화면을 연 뒤 다른 곳에서 바뀌었을 수 있다).
 * - 그 원장 혼자 번역한 책: 책을 지운다
 * - 함께 번역한 책: 그 원장만 번역자에서 빼고 책은 다른 원장에게 남긴다(잠정 기본값, 사용자 확인 필요)
 * - 이미 그 원장이 번역자가 아니면(다른 곳에서 바뀜) 아무것도 하지 않는다
 */
export function planBookRemoval(
  translatorIds: readonly number[],
  doctorId: number,
): BookRemovalPlan {
  if (!translatorIds.includes(doctorId)) return { kind: "skip" }
  const rest = translatorIds.filter((id) => id !== doctorId)
  return rest.length === 0
    ? { kind: "delete" }
    : { kind: "unlink", translatorIds: rest }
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
  deletedIds: readonly number[],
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
  plan.deletes = deletesOf(existing, kept, deletedIds)
  return { ok: true, value: plan }
}
