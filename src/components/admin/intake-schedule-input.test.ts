// 다음 초진 접수 일시·마감 안내문 입력 검증(intake-schedule-input.ts)
import { describe, expect, it } from "vitest"

import { parseIntakeSchedule } from "./intake-schedule-input"

const now = new Date("2027-01-01T00:00:00.000Z").getTime()

describe("parseIntakeSchedule", () => {
  it("한국 시각을 UTC 로 바꾸고 안내문 공백을 지운다", () => {
    expect(
      parseIntakeSchedule(
        { nextOpenAt: "2027-01-10T11:00", closedNotice: " 안내 " },
        now,
      ),
    ).toEqual({
      ok: true,
      value: { nextOpenAt: "2027-01-10T02:00:00.000Z", closedNotice: "안내" },
    })
  })

  it("일시를 비우면 정하지 않은 것(null), 안내문을 비워도 된다", () => {
    expect(
      parseIntakeSchedule({ nextOpenAt: "", closedNotice: "" }, now),
    ).toEqual({ ok: true, value: { nextOpenAt: null, closedNotice: "" } })
  })

  it.each([
    ["형식이 틀림", "2027-01-10"],
    ["없는 날", "2027-02-30T11:00"],
    ["지난 일시", "2026-12-31T08:00"],
  ])("거부: %s", (_name, nextOpenAt) => {
    const result = parseIntakeSchedule({ nextOpenAt, closedNotice: "" }, now)
    expect(result.ok).toBe(false)
    expect(!result.ok && result.field).toBe("nextOpenAt")
  })

  it("거부: 안내문이 문자열이 아님", () => {
    const result = parseIntakeSchedule({ nextOpenAt: "", closedNotice: 3 }, now)
    expect(!result.ok && result.field).toBe("closedNotice")
  })
})
