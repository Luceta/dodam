// 상담 요일 → 공개 화면 문구·요일 표(Task 023-5). 1차 고정 값(data/counseling-days.ts, staff-members.ts schedule)과 같아야 한다.
import { describe, expect, it } from "vitest"

import {
  counselingDayLabels,
  counselingRowOf,
  counselingSchedulePhrase,
} from "./counseling"
import { counselingMatrix } from "./data/counseling-days"
import { staffMembers } from "./data/staff-members"
import type { Weekday } from "./types"

// 시드가 옮긴 값(scripts/seed-content.ts counselingFields)과 같은 입력
const seeded: Record<number, { days: Weekday[]; offersTesting: boolean }> = {
  4: { days: ["mon", "fri"], offersTesting: true },
  5: { days: ["tue", "thu"], offersTesting: false },
  6: { days: ["wed", "fri", "sat"], offersTesting: false },
}

describe("counselingRowOf", () => {
  it.each(
    counselingMatrix.map(
      ({ memberId, dayLabel, services, days }) =>
        [memberId, { dayLabel, services, days }] as const,
    ),
  )("1차 상담진 %i 의 요일 표와 같다", (memberId, expected) => {
    const { days, offersTesting } = seeded[memberId]
    expect(counselingRowOf({ counselingDays: days, offersTesting })).toEqual(
      expected,
    )
  })

  it("상담 요일이 없으면 표에 줄이 없다", () => {
    expect(counselingRowOf({ counselingDays: [], offersTesting: true })).toBe(
      undefined,
    )
    expect(counselingRowOf({})).toBe(undefined)
  })

  it("누른 순서와 상관없이 요일 순서로 놓는다", () => {
    expect(
      counselingRowOf({ counselingDays: ["sat", "mon"], offersTesting: false })
        ?.dayLabel,
    ).toBe("월·토요일")
  })
})

describe("counselingSchedulePhrase", () => {
  it.each(
    staffMembers
      .filter((member) => member.kind === "counselor")
      .map((member) => [member.id, member.schedule] as const),
  )("1차 상담진 %i 의 schedule 문구와 같다", (id, expected) => {
    const { days, offersTesting } = seeded[id]
    expect(counselingSchedulePhrase(days, offersTesting)).toBe(expected)
  })

  it("상담 요일이 없으면 문구가 없다", () => {
    expect(counselingSchedulePhrase([], false)).toBe(undefined)
  })

  it("일요일은 상담 표에 없어 버린다", () => {
    expect(counselingDayLabels(["sun", "tue"])).toEqual(["화"])
  })
})
