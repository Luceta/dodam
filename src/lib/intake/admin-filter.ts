import type { Where } from "payload"

import { kstLocalToIso } from "../kst"

// 관리자 초진접수 목록의 필터·전화번호 검색 조건(PRD 17-2 초진접수 조회 2차, F030).
// 기간(접수 일시, 한국 날짜)·처리 상태·희망 의사(미지정 포함)는 주소의 검색 조건(?from=&to=&status=&doctor=)으로 받는다.
// 전화번호는 주소에 평문을 남기지 않는다. 서버 액션이 전체 번호를 해시로 바꾸고 주소에는 해시(?ph=)만 둔다(protect.ts hashPhone).
// 이름·주민등록번호 앞 7자리는 암호화되어 있어 검색할 수 없다. 틀린 값은 조건 없음으로 본다.

export type IntakeFilter = {
  /** 한국 날짜 YYYY-MM-DD, 이날 0시부터 */
  from?: string
  /** 한국 날짜 YYYY-MM-DD, 이날 끝까지 */
  to?: string
  status?: "waiting" | "answered"
  /** 희망 의사 진료실 번호(접수 글의 preferredDoctor), 또는 고르지 않은 글("none", 화면 표시는 "상관없음") */
  doctor?: number | "none"
  /** 전화번호 해시(base64url) */
  phoneHash?: string
}

type SearchParams = Record<string, string | string[] | undefined> | undefined

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
// HMAC-SHA256 의 base64url(패딩 없음)은 43자다
const PHONE_HASH_PATTERN = /^[A-Za-z0-9_-]{43}$/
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
  if (PHONE_HASH_PATTERN.test(phoneHash)) filter.phoneHash = phoneHash
  return filter
}

export function hasIntakeFilter(filter: IntakeFilter): boolean {
  return Object.values(filter).some((value) => value !== undefined)
}

/** Payload 조회 조건. 조건이 없으면 undefined */
export function intakeFilterWhere(filter: IntakeFilter): Where | undefined {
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
  if (page && page > 1) params.set("page", String(page))
  const query = params.toString()
  return query ? `?${query}` : ""
}
