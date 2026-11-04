// 진료 상태 경계값 검사(ROADMAP Task 009 테스트 체크리스트). 시각은 모두 한국 시각을 UTC 로 바꿔 넣는다.
import { describe, expect, it } from "vitest"

import { clinicHours } from "../content/data/clinic-hours"
import type { Closure } from "../content/types"
import { isoDateTime, kstTime } from "../kst"
import { getClinicStatus } from "./index"

/** 한국 시각 "2026-11-02 10:00" → Date */
const kst = (value: string) => new Date(`${value.replace(" ", "T")}:00+09:00`)

const kindAt = (value: string, closures: readonly Closure[] = []) =>
  getClinicStatus(kst(value), clinicHours, closures).kind

// 2026-11-02 은 월요일, 11-07 은 토요일, 11-08 은 일요일이다
describe("평일(월~금 10:00-19:00, 점심 13:00-14:30)", () => {
  it.each([
    ["2026-11-02 09:59", "closedHours"],
    ["2026-11-02 10:00", "open"], // 진료 시작 포함
    ["2026-11-02 12:59", "open"],
    ["2026-11-02 13:00", "lunch"], // 점심 시작 포함
    ["2026-11-02 14:29", "lunch"],
    ["2026-11-02 14:30", "open"], // 점심 종료 미포함
    ["2026-11-02 18:59", "open"],
    ["2026-11-02 19:00", "closedHours"], // 진료 종료 미포함
  ])("%s → %s", (time, expected) => {
    expect(kindAt(time)).toBe(expected)
  })

  it("화면 글자는 상태 이름표와 같다", () => {
    expect(
      getClinicStatus(kst("2026-11-02 13:00"), clinicHours, []).label,
    ).toBe("점심시간")
  })
})

describe("토요일(09:00-13:00, 점심 없음)·일요일", () => {
  it.each([
    ["2026-11-07 08:59", "closedHours"],
    ["2026-11-07 09:00", "open"],
    ["2026-11-07 12:30", "open"], // 토요일은 점심시간이 없다
    ["2026-11-07 13:00", "closedHours"],
    ["2026-11-08 11:00", "closedDay"], // 일요일 휴진
  ])("%s → %s", (time, expected) => {
    expect(kindAt(time)).toBe(expected)
  })
})

describe("휴진 기간(한국 날짜 기준)", () => {
  // 11-03(화) ~ 11-04(수) 전체 휴진. 날짜 값은 한국 자정(전날 15:00Z)으로 둔다
  const closure: Closure = {
    id: 7,
    startDate: isoDateTime("2026-11-02T15:00:00.000Z"),
    endDate: isoDateTime("2026-11-03T15:00:00.000Z"),
    kind: "full",
    homeLabel: "임시 휴진",
    showBanner: true,
    includeInSchedule: true,
  }

  it.each([
    ["2026-11-02 23:59", "closedHours"], // 시작 전날
    ["2026-11-03 00:30", "closedDay"], // 시작일 한국 00:30 (UTC 로는 전날)
    ["2026-11-03 11:00", "closedDay"],
    ["2026-11-04 11:00", "closedDay"], // 종료일 포함
    ["2026-11-05 11:00", "open"], // 종료 다음 날
  ])("%s → %s", (time, expected) => {
    expect(kindAt(time, [closure])).toBe(expected)
  })

  it("상태를 정한 휴진의 id 를 돌려준다", () => {
    expect(
      getClinicStatus(kst("2026-11-03 11:00"), clinicHours, [closure])
        .closureId,
    ).toBe(7)
  })

  it("원장 휴진은 병원 전체 상태를 바꾸지 않는다", () => {
    expect(kindAt("2026-11-03 11:00", [{ ...closure, kind: "doctor" }])).toBe(
      "open",
    )
  })

  it("단축 진료는 그날 진료 시간만 바꾼다", () => {
    const shortened: Closure = {
      ...closure,
      kind: "shortened",
      shortHours: { start: kstTime("10:00"), end: kstTime("15:00") },
    }
    expect(kindAt("2026-11-03 14:59", [shortened])).toBe("open")
    expect(kindAt("2026-11-03 15:00", [shortened])).toBe("closedHours")
    expect(kindAt("2026-11-03 13:30", [shortened])).toBe("lunch")
  })
})
