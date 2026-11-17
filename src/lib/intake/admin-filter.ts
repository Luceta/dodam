import type { Where } from "payload"

import { isValidPublicId } from "../ids"
import { kstLocalToIso } from "../kst"
import type { PublicId } from "./types"

// 관리자 초진접수 목록의 필터·전화번호 검색 조건(PRD 17-2 초진접수 조회 2차, F030).
// 기간(접수 일시, 한국 날짜)·처리 상태·희망 의사(미지정 포함)는 주소의 검색 조건(?from=&to=&status=&doctor=)으로 받는다.
// 전화번호·생년월일은 주소에 평문을 남기지 않는다. 서버 액션이 해시로 바꾸고 주소에는 해시만 둔다(protect.ts).
// 전체 번호는 ?ph=, 뒷자리 4자리는 ?p4=, 주민등록번호 앞 6자리(생년월일)는 ?bd= 다(사용자 요청 2026-11-16: 뒷자리·생년월일 찾기).
// 목록의 "중복" 표시를 누르면 그 글과 같은 전화번호의 글만 본다(?dup={publicId}). 해시 대신 글 주소를 넘기고 서버가 번호를 찾는다(admin.ts).
// 이름은 암호화되어 있어 검색할 수 없다. 틀린 값은 조건 없음으로 본다.

export type IntakeFilter = {
  /** 한국 날짜 YYYY-MM-DD, 이날 0시부터 */
  from?: string
  /** 한국 날짜 YYYY-MM-DD, 이날 끝까지 */
  to?: string
  status?: "waiting" | "answered"
  /** 희망 의사 진료실 번호(접수 글의 preferredDoctor), 또는 고르지 않은 글("none", 화면 표시는 "상관없음") */
  doctor?: number | "none"
  /** 전체 전화번호 해시(base64url) */
  phoneHash?: string
  /** 전화번호 뒷자리 4자리 해시(base64url) */
  phoneLast4Hash?: string
  /** 생년월일(주민등록번호 앞 6자리) 해시(base64url) */
  birthDateHash?: string
  /** 이 글과 같은 전화번호의 글만(중복 모아 보기) */
  samePhoneAs?: PublicId
}

type SearchParams = Record<string, string | string[] | undefined> | undefined

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
// HMAC-SHA256 의 base64url(패딩 없음)은 43자다
const HASH_PATTERN = /^[A-Za-z0-9_-]{43}$/
const DAY_MS = 24 * 60 * 60 * 1000

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? ""

/** 한국 날짜의 0시(UTC ISO). 달력에 없는 날이면 null */
const kstDayStart = (date: string) =>
  DATE_PATTERN.test(date) ? kstLocalToIso(`${date}T00:00`) : null

export function parseIntakeFilter(params: SearchParams): IntakeFilter {
  const filter: IntakeFilter = {}
  let from = first(params?.from)
  let to = first(params?.to)
  // 시작이 끝보다 늦으면 바꿔 준다
  if (kstDayStart(from) && kstDayStart(to) && from > to) [from, to] = [to, from]
  if (kstDayStart(from)) filter.from = from
  if (kstDayStart(to)) filter.to = to

  const status = first(params?.status)
  if (status === "waiting" || status === "answered") filter.status = status

  const doctor = first(params?.doctor)
  if (doctor === "none") filter.doctor = "none"
  else if (/^[1-9]\d{0,8}$/.test(doctor)) filter.doctor = Number(doctor)

  const phoneHash = first(params?.ph)
  if (HASH_PATTERN.test(phoneHash)) filter.phoneHash = phoneHash
  const phoneLast4Hash = first(params?.p4)
  if (HASH_PATTERN.test(phoneLast4Hash)) filter.phoneLast4Hash = phoneLast4Hash
  const birthDateHash = first(params?.bd)
  if (HASH_PATTERN.test(birthDateHash)) filter.birthDateHash = birthDateHash
  const samePhoneAs = first(params?.dup)
  if (isValidPublicId(samePhoneAs)) filter.samePhoneAs = samePhoneAs
  return filter
}

export function hasIntakeFilter(filter: IntakeFilter): boolean {
  return Object.values(filter).some((value) => value !== undefined)
}

/**
 * Payload 조회 조건. 조건이 없으면 undefined.
 * samePhoneAs 는 서버가 그 글의 전화번호 해시를 찾아 samePhoneHash 로 넘긴다(그 글이 없으면 null: 아무 글도 맞지 않는다)
 */
export function intakeFilterWhere(
  filter: IntakeFilter,
  samePhoneHash?: string | null,
): Where | undefined {
  const and: Where[] = []
  const from = filter.from ? kstDayStart(filter.from) : null
  const toStart = filter.to ? kstDayStart(filter.to) : null
  if (from) and.push({ receivedAt: { greater_than_equal: from } })
  if (toStart) {
    const end = new Date(new Date(toStart).getTime() + DAY_MS).toISOString()
    and.push({ receivedAt: { less_than: end } })
  }
  if (filter.status) and.push({ status: { equals: filter.status } })
  if (filter.doctor === "none") and.push({ preferredDoctor: { exists: false } })
  else if (filter.doctor !== undefined)
    and.push({ preferredDoctor: { equals: filter.doctor } })
  if (filter.phoneHash) and.push({ phoneHash: { equals: filter.phoneHash } })
  if (filter.phoneLast4Hash)
    and.push({ phoneLast4Hash: { equals: filter.phoneLast4Hash } })
  if (filter.birthDateHash)
    and.push({ birthDateHash: { equals: filter.birthDateHash } })
  if (filter.samePhoneAs)
    and.push(
      samePhoneHash
        ? { phoneHash: { equals: samePhoneHash } }
        : { id: { equals: 0 } },
    )
  return and.length > 0 ? { and } : undefined
}

/** 주소 검색 조건("?from=…"). 쪽 번호를 넘기면 함께 붙인다. 조건이 없으면 쪽 번호만, 그것도 없으면 "" */
export function intakeFilterQuery(filter: IntakeFilter, page?: number): string {
  const params = new URLSearchParams()
  if (filter.from) params.set("from", filter.from)
  if (filter.to) params.set("to", filter.to)
  if (filter.status) params.set("status", filter.status)
  if (filter.doctor !== undefined) params.set("doctor", String(filter.doctor))
  if (filter.phoneHash) params.set("ph", filter.phoneHash)
  if (filter.phoneLast4Hash) params.set("p4", filter.phoneLast4Hash)
  if (filter.birthDateHash) params.set("bd", filter.birthDateHash)
  if (filter.samePhoneAs) params.set("dup", filter.samePhoneAs)
  if (page && page > 1) params.set("page", String(page))
  const query = params.toString()
  return query ? `?${query}` : ""
}

/** 전화번호·생년월일 찾기 조건이 있는지(목록 위 "찾은 결과" 표시와 빈 칸 채우기에 쓴다) */
export function hasIntakeSearch(filter: IntakeFilter): boolean {
  return Boolean(
    filter.phoneHash ||
    filter.phoneLast4Hash ||
    filter.birthDateHash ||
    filter.samePhoneAs,
  )
}

export type IntakeSearchInput =
  | {
      ok: true
      /** full: 전체 번호, last4: 뒷자리 4자리. 숫자만 */
      phone?: { kind: "full" | "last4"; digits: string }
      /** 생년월일 YYMMDD */
      birth?: string
    }
  | { ok: false; field: "phone" | "birth"; message: string }

/**
 * "찾기" 입력 검사. 전화번호는 전체 번호나 뒷자리 4자리, 생년월일은 주민등록번호 앞 6자리(YYMMDD)다.
 * 둘 중 하나는 있어야 하고, 둘 다 넣으면 둘 다 맞는 글을 찾는다. 해시는 서버 액션이 만든다
 */
export function parseIntakeSearchInput(input: {
  phone?: unknown
  birth?: unknown
}): IntakeSearchInput {
  const phone = String(input.phone ?? "").replace(/\D/g, "")
  const birth = String(input.birth ?? "").replace(/\D/g, "")
  if (!phone && !birth)
    return {
      ok: false,
      field: "phone",
      message: "전화번호나 생년월일을 입력해 주세요.",
    }
  const result: IntakeSearchInput = { ok: true }
  if (phone) {
    if (/^0\d{9,10}$/.test(phone))
      result.phone = { kind: "full", digits: phone }
    else if (/^\d{4}$/.test(phone))
      result.phone = { kind: "last4", digits: phone }
    else
      return {
        ok: false,
        field: "phone",
        message: "전화번호는 전체 번호나 뒷자리 4자리로 입력해 주세요.",
      }
  }
  if (birth) {
    if (!isBirthDate(birth))
      return {
        ok: false,
        field: "birth",
        message: "생년월일은 주민등록번호 앞 6자리로 입력해 주세요. 예: 900101",
      }
    result.birth = birth
  }
  return result
}

/** YYMMDD 가 달력에 있는 날인지. 세기를 모르므로 2월 29일은 받는다 */
function isBirthDate(value: string): boolean {
  if (!/^\d{6}$/.test(value)) return false
  const month = Number(value.slice(2, 4))
  const day = Number(value.slice(4, 6))
  const days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]
  return days !== undefined && day >= 1 && day <= days
}
