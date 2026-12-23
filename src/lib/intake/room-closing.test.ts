// 진료실별 초진 접수 마감(사용자 결정 2026-12-22)의 마감 진료실 목록·안내창 문구
import { describe, expect, it } from "vitest"

import type { StaffMember } from "../content/types"
import {
  closedRoomNumbers,
  defaultRoomClosedNotice,
  roomClosedNotice,
} from "./room-closing"

const doctor = (fields: Partial<StaffMember>): StaffMember => ({
  id: 1,
  kind: "doctor",
  name: "가나다",
  title: "원장",
  photo: { src: "", alt: "" },
  summary: "",
  careers: [],
  order: 1,
  isVisible: true,
  ...fields,
})

describe("closedRoomNumbers", () => {
  it("마감한 원장의 진료실 번호만 모은다. 값이 없으면(기본값) 마감 아님", () => {
    expect(
      closedRoomNumbers([
        doctor({ roomNumber: 1, intakeClosed: true }),
        doctor({ roomNumber: 2, intakeClosed: false }),
        doctor({ roomNumber: 3 }),
        // 진료실 번호가 없으면 고르는 칸에 없으므로 빼 둔다
        doctor({ intakeClosed: true }),
      ]),
    ).toEqual([1])
  })
})

describe("roomClosedNotice", () => {
  it("관리자 문구가 있으면 그 문구만(A안), 없거나 공백이면 기본 한 줄", () => {
    expect(
      roomClosedNotice({
        roomNumber: 1,
        intakeClosedNotice: "2월 접수를 부탁드립니다.",
      }),
    ).toBe("2월 접수를 부탁드립니다.")
    expect(roomClosedNotice({ roomNumber: 2, intakeClosedNotice: "  " })).toBe(
      "2진료실 접수가 마감되었습니다.",
    )
    expect(roomClosedNotice({ roomNumber: 3 })).toBe(defaultRoomClosedNotice(3))
  })
})
