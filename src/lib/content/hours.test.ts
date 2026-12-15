// 진료시간 화면 문구(hours.ts). 지금 진료시간으로는 문구가 바뀌지 않고, 요일마다 시간이 다르면 같은 요일끼리 묶는다
import { describe, expect, it } from "vitest"

import { clinicHours } from "./data/clinic-hours"
import { hoursSummaryLine, hoursTable, weekdayHoursLine } from "./hours"
import type { ClinicHours, ClinicHoursDay, KstTime } from "./types"

const t = (value: string) => value as KstTime

/** 지금 진료시간에서 몇 요일만 바꾼 값 */
function withDays(
  ...changes: (Partial<ClinicHoursDay> & Pick<ClinicHoursDay, "day">)[]
): ClinicHours {
  return {
    weekly: clinicHours.weekly.map((row) => {
      const change = changes.find((item) => item.day === row.day)
      return change ? { ...row, ...change } : row
    }),
  }
}

describe("지금 진료시간(문구가 그대로다)", () => {
  it("오시는 길 진료시간표 4줄", () => {
    expect(hoursTable(clinicHours)).toEqual([
      { label: "월~금", value: "오전 10:00 - 오후 07:00" },
      { label: "토요일", value: "오전 09:00 - 오후 01:00 (점심시간 없음)" },
      { label: "점심시간", value: "오후 01:00 - 오후 02:30" },
      { label: "휴진", value: "일요일, 공휴일" },
    ])
  })

  it("한 줄 요약과 평일 줄", () => {
    expect(hoursSummaryLine(clinicHours)).toBe(
      "월~금 오전 10:00 - 오후 07:00 · 토 오전 09:00 - 오후 01:00",
    )
    expect(weekdayHoursLine(clinicHours)).toBe("평일 오전 10:00 - 오후 07:00")
  })
})

describe("요일마다 시간이 다르면 같은 요일끼리 묶는다", () => {
  const fridayShort = withDays({ day: "fri", end: t("17:00") })

  it("금요일만 일찍 끝나면 월~목·금요일로 나눈다", () => {
    expect(hoursTable(fridayShort).slice(0, 3)).toEqual([
      { label: "월~목", value: "오전 10:00 - 오후 07:00" },
      { label: "금요일", value: "오전 10:00 - 오후 05:00" },
      { label: "토요일", value: "오전 09:00 - 오후 01:00 (점심시간 없음)" },
    ])
    expect(hoursSummaryLine(fridayShort)).toBe(
      "월~목 오전 10:00 - 오후 07:00 · 금 오전 10:00 - 오후 05:00 · 토 오전 09:00 - 오후 01:00",
    )
    expect(weekdayHoursLine(fridayShort)).toBe(
      "월~목 오전 10:00 - 오후 07:00 · 금 오전 10:00 - 오후 05:00",
    )
  })

  it("점심시간이 요일마다 다르면 묶음마다 줄을 둔다", () => {
    const rows = hoursTable(
      withDays({ day: "fri", lunchStart: t("12:00"), lunchEnd: t("13:00") }),
    )
    expect(rows.filter((row) => row.label.startsWith("점심시간"))).toEqual([
      { label: "점심시간 (월~목)", value: "오후 01:00 - 오후 02:30" },
      { label: "점심시간 (금요일)", value: "오후 12:00 - 오후 01:00" },
    ])
  })

  it("휴진 요일은 휴진 줄에 요일 순서로 넣는다", () => {
    const rows = hoursTable(withDays({ day: "sat", isClosed: true }))
    expect(rows.map((row) => row.label)).toEqual(["월~금", "점심시간", "휴진"])
    expect(rows.at(-1)).toEqual({
      label: "휴진",
      value: "토요일, 일요일, 공휴일",
    })
  })

  it("수요일이 휴진이면 앞뒤를 따로 묶는다", () => {
    const rows = hoursTable(withDays({ day: "wed", isClosed: true }))
    expect(rows.slice(0, 3).map((row) => row.label)).toEqual([
      "월~화",
      "목~금",
      "토요일",
    ])
    expect(rows.at(-1)?.value).toBe("수요일, 일요일, 공휴일")
  })
})
