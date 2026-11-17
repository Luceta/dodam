// 한국 시각 입력값 ↔ 저장값(kst.ts)
import { describe, expect, it } from "vitest"

import { isoDateTime, isoToKstLocal, kstLocalToIso } from "./kst"

describe("kstLocalToIso / isoToKstLocal", () => {
  it("한국 시각 입력값을 UTC 저장값으로, 다시 입력값으로 바꾼다", () => {
    expect(kstLocalToIso("2027-01-10T11:00")).toBe("2027-01-10T02:00:00.000Z")
    // 한국 자정 직후는 UTC 로 전날이다
    expect(kstLocalToIso("2027-01-10T00:30")).toBe("2027-01-09T15:30:00.000Z")
    expect(isoToKstLocal(isoDateTime("2027-01-09T15:30:00.000Z"))).toBe(
      "2027-01-10T00:30",
    )
  })

  it.each(["", "2027-01-10", "2027-02-30T11:00", "2027-01-10T24:00", "x"])(
    "형식이 틀리거나 없는 날이면 null: %s",
    (value) => {
      expect(kstLocalToIso(value)).toBeNull()
    },
  )
})
