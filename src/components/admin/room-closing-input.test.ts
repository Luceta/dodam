// 관리자 "진료실별 접수 마감" 입력 검사와 상자 줄 만들기(사용자 결정 2026-12-22)
import { describe, expect, it } from "vitest"

import type { StaffMember } from "@/lib/content/types"

import {
  parseRoomClosedInput,
  parseRoomNoticeInput,
  ROOM_NOTICE_MAX,
  toAdminRoomClosings,
} from "./room-closing-input"

const member = (fields: Partial<StaffMember>): StaffMember => ({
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

describe("parseRoomClosedInput", () => {
  it("문서 id 와 참/거짓만 받는다", () => {
    expect(parseRoomClosedInput({ id: 3, closed: true })).toEqual({
      ok: true,
      value: { id: 3, closed: true },
    })
    expect(parseRoomClosedInput({ id: 3, closed: "true" }).ok).toBe(false)
    expect(parseRoomClosedInput({ id: 0, closed: false }).ok).toBe(false)
    expect(parseRoomClosedInput({ id: "3", closed: false }).ok).toBe(false)
    expect(parseRoomClosedInput(null).ok).toBe(false)
  })
})

describe("parseRoomNoticeInput", () => {
  it("줄바꿈은 두고 앞뒤 공백만 지운다. 비워도 된다", () => {
    expect(
      parseRoomNoticeInput({ id: 1, notice: "  첫 줄\r\n둘째 줄  " }),
    ).toEqual({ ok: true, value: { id: 1, notice: "첫 줄\n둘째 줄" } })
    expect(parseRoomNoticeInput({ id: 1, notice: "" })).toEqual({
      ok: true,
      value: { id: 1, notice: "" },
    })
    expect(parseRoomNoticeInput({ id: 1 })).toEqual({
      ok: true,
      value: { id: 1, notice: "" },
    })
  })

  it("글자 수를 넘기거나 값 꼴이 틀리면 거절한다", () => {
    expect(
      parseRoomNoticeInput({ id: 1, notice: "가".repeat(ROOM_NOTICE_MAX) }).ok,
    ).toBe(true)
    const tooLong = parseRoomNoticeInput({
      id: 1,
      notice: "가".repeat(ROOM_NOTICE_MAX + 1),
    })
    expect(!tooLong.ok && tooLong.message).toMatch(/500자/)
    expect(parseRoomNoticeInput({ id: 1, notice: 3 }).ok).toBe(false)
    expect(parseRoomNoticeInput({ id: -1, notice: "" }).ok).toBe(false)
  })
})

describe("toAdminRoomClosings", () => {
  it("진료실 번호가 있는 원장만 진료실 번호 순으로, 값이 없으면 마감 아님·빈 문구", () => {
    expect(
      toAdminRoomClosings([
        member({ id: 3, roomNumber: 3, name: "다" }),
        member({
          id: 1,
          roomNumber: 1,
          name: "가",
          intakeClosed: true,
          intakeClosedNotice: "안내",
        }),
        member({ id: 9, name: "진료실 없음" }),
        member({ id: 7, kind: "counselor", title: "임상심리사" }),
      ]),
    ).toEqual([
      {
        id: 1,
        roomNumber: 1,
        doctorName: "가 원장",
        closed: true,
        notice: "안내",
      },
      {
        id: 3,
        roomNumber: 3,
        doctorName: "다 원장",
        closed: false,
        notice: "",
      },
    ])
  })
})
