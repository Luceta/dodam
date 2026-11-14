// 날짜·시각 값의 형식 검증과 한국 시각(KST) 변환.
// 저장은 DB(Payload `date`)와 같은 UTC ISO 표기 그대로 하고, 표시·비교할 때만 여기서 KST 로 바꾼다.
// 순수 함수만 둔다. new Date() 로 현재 시각을 만들지 않는다. 현재 시각은 호출하는 쪽이
// 요청 시점에 만들어 인자로 넘긴다(캐시 함수 안 금지, PRD 13-4, 규칙 5.5).
// 잘못된 값은 조용히 넘기지 않고 던진다. 데이터 모듈이 로드될 때 바로 드러나게 하려는 것이다.

import type { IsoDateTime, KstDate, KstTime } from "./content/types"

const KST_TIME_ZONE = "Asia/Seoul"

// ---------------------------------------------------------------------------
// UTC 시점: "2026-10-02T15:00:00.000Z"
// ---------------------------------------------------------------------------

/** `YYYY-MM-DDTHH:mm:ss` + 선택적 소수 초 1~3자리 + `Z`. 오프셋(+09:00)은 받지 않는다 */
export const ISO_DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?Z$/

/** 형식이 맞고 달력에 실제로 있는 시점인지 본다(2026-02-31, 24시 등은 거부) */
export function isIsoDateTime(value: string): value is IsoDateTime {
  const match = ISO_DATE_TIME_PATTERN.exec(value)
  if (!match) return false
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number)
  if (hour > 23 || minute > 59 || second > 59) return false
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

/** 데이터를 쓸 때 감싸는 생성 함수. 형식이 틀리면 던진다 */
export function isoDateTime(value: string): IsoDateTime {
  if (!isIsoDateTime(value)) {
    throw new RangeError(
      `UTC ISO 일시 형식이 아닙니다: "${value}" (예: 2026-10-02T15:00:00.000Z)`,
    )
  }
  return value
}

// ---------------------------------------------------------------------------
// 하루 중 시각: "09:30"
// ---------------------------------------------------------------------------

export const KST_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

export function isKstTime(value: string): value is KstTime {
  return KST_TIME_PATTERN.test(value)
}

export function kstTime(value: string): KstTime {
  if (!isKstTime(value)) {
    throw new RangeError(`HH:mm 형식이 아닙니다: "${value}" (예: 09:30)`)
  }
  return value
}

// ---------------------------------------------------------------------------
// KST 변환
// ---------------------------------------------------------------------------

const kstDateParts = new Intl.DateTimeFormat("en-US", {
  timeZone: KST_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/**
 * 시점을 한국 날짜 "YYYY-MM-DD" 로 바꾼다. 휴진·공지 게시일처럼 달력 날짜를 비교할 때 쓴다.
 * 예: 2026-10-02T15:30:00.000Z(한국 시각 10-03 00:30) → "2026-10-03"
 * 결과는 0 을 채운 문자열이라 날짜끼리 `<=` 로 비교해도 순서가 맞다.
 */
export function toKstDate(instant: Date | IsoDateTime): KstDate {
  const date = typeof instant === "string" ? new Date(instant) : instant
  if (Number.isNaN(date.getTime())) {
    throw new RangeError("유효하지 않은 시점입니다.")
  }
  const parts = Object.fromEntries(
    kstDateParts.formatToParts(date).map((part) => [part.type, part.value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}` as KstDate
}

// ---------------------------------------------------------------------------
// 입력 칸(<input type="datetime-local">)의 한국 시각 "YYYY-MM-DDTHH:mm" ↔ 저장값(UTC ISO)
// 관리자가 고르는 다음 접수 일시처럼 사람이 한국 시각으로 넣는 값에 쓴다. 한국은 서머타임이 없어 항상 UTC+9 다
// ---------------------------------------------------------------------------

const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const KST_LOCAL_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/

/** 한국 시각 "2026-01-10T11:00" → "2026-01-10T02:00:00.000Z". 형식이 틀리거나 달력에 없는 날이면 null */
export function kstLocalToIso(value: string): IsoDateTime | null {
  const match = KST_LOCAL_PATTERN.exec(value)
  if (!match) return null
  const [year, month, day, hour, minute] = match.slice(1, 6).map(Number)
  if (hour > 23 || minute > 59) return null
  const local = new Date(Date.UTC(year, month - 1, day, hour, minute))
  if (
    local.getUTCFullYear() !== year ||
    local.getUTCMonth() !== month - 1 ||
    local.getUTCDate() !== day
  )
    return null
  return new Date(local.getTime() - KST_OFFSET_MS).toISOString() as IsoDateTime
}

/** 저장값(UTC ISO) → 입력 칸에 넣을 한국 시각 "YYYY-MM-DDTHH:mm" */
export function isoToKstLocal(instant: IsoDateTime): string {
  return new Date(new Date(instant).getTime() + KST_OFFSET_MS)
    .toISOString()
    .slice(0, 16)
}

// ---------------------------------------------------------------------------
// 표시용 문구. 저장하지 않고 화면에 그릴 때만 만든다.
// ---------------------------------------------------------------------------

const kstDateTimeFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: KST_TIME_ZONE,
  month: "long",
  day: "numeric",
  weekday: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
})

/** 한국 시각의 "11월 2일 (월) 오전 10:00" 형태 문구 */
export function formatKstDateTime(instant: IsoDateTime): string {
  return kstDateTimeFormat.format(new Date(instant))
}

/** 한국 날짜의 월·일 숫자. 휴진 날짜 문구처럼 "10월 3일"을 조립할 때 쓴다 */
export function getKstMonthDay(instant: IsoDateTime): {
  month: number
  day: number
} {
  const [, month, day] = toKstDate(instant).split("-").map(Number)
  return { month, day }
}
