// 희망 의사 표시 이름(doctor-label.ts)
import { describe, expect, it } from "vitest"

import type { StaffMember } from "../content/types"
import { doctorLabel, doctorLabelParts } from "./doctor-label"

const doctors = [
  { roomNumber: 1, name: "임미정", title: "원장" },
] as unknown as StaffMember[]

describe("doctorLabel", () => {
  it("진료실 번호로 원장을 찾는다", () => {
    expect(doctorLabel(doctors, 1)).toBe("1진료실 임미정 원장님")
  })

  it("값이 없으면 상관없음", () => {
    expect(doctorLabel(doctors, undefined)).toBe("상관없음")
  })

  it("그 진료실 원장이 지워졌으면 번호만(상관없음으로 바꾸지 않는다)", () => {
    expect(doctorLabel(doctors, 2)).toBe("2진료실")
  })
})

describe("doctorLabelParts", () => {
  it("진료실 줄과 이름 줄로 나눈다", () => {
    expect(doctorLabelParts(doctors, 1)).toEqual({
      room: "1진료실",
      name: "임미정 원장님",
    })
  })

  it("값이 없으면 진료실 줄 없이 상관없음", () => {
    expect(doctorLabelParts(doctors, undefined)).toEqual({ name: "상관없음" })
  })

  it("그 진료실 원장이 지워졌으면 진료실 줄 없이 번호만", () => {
    expect(doctorLabelParts(doctors, 2)).toEqual({ name: "2진료실" })
  })
})
