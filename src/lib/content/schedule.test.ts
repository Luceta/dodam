// 진료 일정 팝업 내용(PRD F004).
import { describe, expect, it } from "vitest"

import { isoDateTime } from "../kst"
import { activePopup, intakeLine, scheduleLines } from "./schedule"
import type { Closure, Popup, StaffMember } from "./types"

const popup = (
  id: number,
  startsAt: string,
  endsAt: string,
  extra: Partial<Popup> = {},
): Popup => ({
  id,
  title: `팝업 ${id}`,
  body: "",
  startsAt: isoDateTime(startsAt),
  endsAt: isoDateTime(endsAt),
  isActive: true,
  priority: id,
  allowHideToday: true,
  allowHideForever: false,
  contentVersion: 1,
  ...extra,
})

describe("activePopup", () => {
  const popups = [
    popup(1, "2026-11-01T00:00:00.000Z", "2026-11-10T00:00:00.000Z"),
    popup(2, "2026-11-01T00:00:00.000Z", "2026-11-30T00:00:00.000Z"),
    popup(0, "2026-10-01T00:00:00.000Z", "2026-10-31T00:00:00.000Z"),
    popup(3, "2026-11-01T00:00:00.000Z", "2026-11-30T00:00:00.000Z", {
      isActive: false,
      priority: -1,
    }),
  ]
  it("기간 안·켜진 것 중 우선순위 1위 하나", () => {
    expect(activePopup(popups, new Date("2026-11-05T00:00:00.000Z"))?.id).toBe(
      1,
    )
    expect(activePopup(popups, new Date("2026-11-10T00:00:00.000Z"))?.id).toBe(
      2,
    ) // 끝 미포함
    expect(
      activePopup(popups, new Date("2026-12-01T00:00:00.000Z")),
    ).toBeUndefined()
  })
})

describe("scheduleLines", () => {
  const doctors = [{ id: 2, name: "박미희", roomNumber: 2 }] as StaffMember[]
  const closure = (
    id: number,
    start: string,
    end: string,
    extra: Partial<Closure> = {},
  ): Closure => ({
    id,
    startDate: isoDateTime(start),
    endDate: isoDateTime(end),
    kind: "full",
    homeLabel: `사유 ${id}`,
    showBanner: true,
    includeInSchedule: true,
    ...extra,
  })
  it("이번 달(한국 날짜) 휴진만, 원장 휴진은 따로", () => {
    const lines = scheduleLines(
      [
        closure(1, "2026-11-19T15:00:00.000Z", "2026-11-19T15:00:00.000Z"),
        closure(2, "2026-11-24T15:00:00.000Z", "2026-11-24T15:00:00.000Z", {
          kind: "doctor",
          doctor: 2,
        }),
        closure(3, "2026-12-01T15:00:00.000Z", "2026-12-01T15:00:00.000Z"),
        closure(4, "2026-11-02T15:00:00.000Z", "2026-11-02T15:00:00.000Z", {
          includeInSchedule: false,
        }),
      ],
      doctors,
      new Date("2026-11-04T12:00:00.000Z"),
    )
    expect(lines.closureLines).toEqual(["11월 20일(금) · 사유 1 · 휴진"])
    expect(lines.doctorLines).toEqual([
      "11월 25일(수) · 2진료실 박미희 원장 휴진",
    ])
  })
})

describe("intakeLine", () => {
  it("마감일 때만 다음 접수 일시를 알린다", () => {
    const at = isoDateTime("2026-11-10T02:00:00.000Z")
    expect(intakeLine(true, at)).toBeUndefined()
    expect(intakeLine(false, at)).toBe(
      "지금은 접수 마감 · 다음 초진 접수 · 11월 10일 (화) 오전 11:00부터",
    )
  })

  it("다음 접수 일시가 없거나 지났으면(null) 마감만 알린다", () => {
    expect(intakeLine(false, null)).toBe("지금은 접수 마감")
    expect(intakeLine(true, null)).toBeUndefined()
  })
})
