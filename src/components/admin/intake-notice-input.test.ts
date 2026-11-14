import { describe, expect, it } from "vitest"

import { NOTICE_TITLE_MAX, parseNoticeInput } from "./intake-notice-input"

describe("parseNoticeInput", () => {
  it("앞뒤 공백을 지우고 줄바꿈을 맞춘다", () => {
    expect(parseNoticeInput({ title: " 안내 ", body: "가\r\n나 \n" })).toEqual({
      ok: true,
      value: { title: "안내", body: "가\n나" },
    })
  })

  it("고칠 때는 id 를 그대로 넘긴다", () => {
    expect(parseNoticeInput({ id: 3, title: "안내", body: "내용" })).toEqual({
      ok: true,
      value: { id: 3, title: "안내", body: "내용" },
    })
  })

  it("제목이 비면 제목 칸 오류다", () => {
    expect(parseNoticeInput({ title: "  ", body: "내용" })).toEqual({
      ok: false,
      field: "title",
      message: "제목을 입력해 주세요.",
    })
  })

  it("내용이 비면 내용 칸 오류다", () => {
    expect(parseNoticeInput({ title: "안내", body: "\n \n" })).toMatchObject({
      ok: false,
      field: "body",
    })
  })

  it("제목 길이를 넘기면 거부한다", () => {
    const title = "가".repeat(NOTICE_TITLE_MAX + 1)
    expect(parseNoticeInput({ title, body: "내용" })).toMatchObject({
      ok: false,
      field: "title",
    })
    expect(
      parseNoticeInput({ title: title.slice(1), body: "내용" }),
    ).toMatchObject({ ok: true })
  })

  it("id 꼴이 틀리거나 객체가 아니면 거부한다", () => {
    for (const input of [
      null,
      "x",
      { id: "3", title: "안내", body: "내용" },
      { id: -1, title: "안내", body: "내용" },
      { id: 1.5, title: "안내", body: "내용" },
    ]) {
      expect(parseNoticeInput(input)).toMatchObject({ ok: false })
    }
  })

  it("글자가 아닌 값은 빈 값으로 본다", () => {
    expect(parseNoticeInput({ title: 1, body: "내용" })).toMatchObject({
      ok: false,
      field: "title",
    })
  })
})
