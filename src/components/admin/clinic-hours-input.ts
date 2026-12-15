import type { ValidationFieldError } from "payload"

import { clinicHoursErrors } from "@/collections/content-validation"
import { KST_TIME_PATTERN } from "@/lib/kst"
import type { Weekday } from "@/lib/content/types"

import type { Parsed } from "./content-input"

// 진료시간 관리 화면 저장(saveClinicHours)의 입력 검증. 시각 순서 규칙은 clinic-hours Global 저장 훅과 같은
// clinicHoursErrors 를 써서 두 곳의 문구가 같다. 그 함수가 payload 를 불러오므로 브라우저 화면이 쓰는
// content-input.ts 와 따로 둔다(서버 저장과 단위 테스트만 부른다).

export const clinicHoursWeekdays: readonly Weekday[] = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
]

const dayNames: Record<Weekday, string> = {
  mon: "월요일",
  tue: "화요일",
  wed: "수요일",
  thu: "목요일",
  fri: "금요일",
  sat: "토요일",
  sun: "일요일",
}

export type ClinicHoursRowInput = {
  day: Weekday
  isClosed: boolean
  start?: string
  end?: string
  lunchStart?: string
  lunchEnd?: string
}

const timeKeys = ["start", "end", "lunchStart", "lunchEnd"] as const

/**
 * 화면이 넘긴 월~일 7줄. 순서가 요일 순서와 같아야 한다. 빈 시각("")은 뺀다.
 * 휴진 요일은 시각을 저장하지 않는다(공개 화면이 휴진으로만 보인다)
 */
export function parseClinicHours(
  input: unknown,
): Parsed<ClinicHoursRowInput[]> {
  const unreadable = {
    ok: false as const,
    message:
      "진료시간을 읽지 못했습니다. 화면을 새로 고친 뒤 다시 저장해 주세요.",
  }
  if (!Array.isArray(input) || input.length !== clinicHoursWeekdays.length)
    return unreadable
  const rows: ClinicHoursRowInput[] = []
  for (const [index, raw] of input.entries()) {
    const day = clinicHoursWeekdays[index]
    if (raw == null || typeof raw !== "object" || raw.day !== day)
      return unreadable
    if (typeof raw.isClosed !== "boolean") return unreadable
    if (raw.isClosed) {
      rows.push({ day, isClosed: true })
      continue
    }
    const row: ClinicHoursRowInput = { day, isClosed: false }
    for (const key of timeKeys) {
      const value: unknown = raw[key]
      if (value == null || value === "") continue
      if (typeof value !== "string" || !KST_TIME_PATTERN.test(value))
        return {
          ok: false,
          message: `${dayNames[day]}: 시각을 다시 골라 주세요.`,
        }
      row[key] = value
    }
    rows.push(row)
  }
  const [first]: ValidationFieldError[] = clinicHoursErrors(rows)
  if (first) return { ok: false, message: first.message }
  return { ok: true, value: rows }
}
