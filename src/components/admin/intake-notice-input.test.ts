import { describe, expect, it } from "vitest"

import {
  NOTICE_TITLE_MAX,
  noticeDateLabel,
  parseNoticeInput,
} from "./intake-notice-input"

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

  it("내용은 비워도 된다(제목만 있는 공지, 고치기 포함)", () => {
    expect(parseNoticeInput({ title: "안내", body: "\n \n" })).toEqual({
      ok: true,
      value: { title: "안내", body: "" },
    })
    expect(parseNoticeInput({ id: 3, title: "마감 안내" })).toEqual({
      ok: true,
      value: { id: 3, title: "마감 안내", body: "" },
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

describe("noticeDateLabel", () => {
  const imported = "2026-11-14T03:22:16.310Z" // 예전 사이트에서 옮겨 온 시각(createdAt)

  it("게시일을 연도까지 한국 날짜로 적는다", () => {
    expect(
      noticeDateLabel({
        publishedAt: "2025-09-30T15:00:00.000Z",
        createdAt: imported,
        updatedAt: imported,
      }),
    ).toBe("2025.10.01")
  })

  it("만든 날보다 뒤에 고쳤으면 수정일을 붙인다", () => {
    expect(
      noticeDateLabel({
        publishedAt: "2025-09-30T15:00:00.000Z",
        createdAt: imported,
        updatedAt: "2026-11-16T07:40:58.221Z",
      }),
    ).toBe("2025.10.01 · 수정 2026.11.16")
  })

  it("옮겨 온 날 같은 날에 고친 것은 수정일로 보지 않는다(한국 날짜 기준)", () => {
    expect(
      noticeDateLabel({
        publishedAt: "2026-09-19T15:00:00.000Z",
        createdAt: imported,
        updatedAt: "2026-11-14T04:04:09.121Z",
      }),
    ).toBe("2026.09.20")
  })

  it("새로 쓴 공지를 다음 날 고치면 수정일을 붙인다", () => {
    const written = "2026-12-15T01:00:00.000Z"
    expect(
      noticeDateLabel({
        publishedAt: written,
        createdAt: written,
        updatedAt: "2026-12-16T02:00:00.000Z",
      }),
    ).toBe("2026.12.15 · 수정 2026.12.16")
  })

  it("시각을 읽지 못하면 게시일만 적는다", () => {
    expect(
      noticeDateLabel({
        publishedAt: "2026-11-13T01:00:00.000Z",
        createdAt: null,
        updatedAt: null,
      }),
    ).toBe("2026.11.13")
  })
})
