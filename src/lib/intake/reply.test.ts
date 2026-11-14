// 병원 답변 입력 검증(reply.ts)
import { describe, expect, it } from "vitest"

import { parseReplyBody } from "./reply"

describe("parseReplyBody", () => {
  it("앞뒤 공백을 지운다(줄바꿈은 그대로)", () => {
    expect(parseReplyBody("  연락드렸습니다.\n예약 완료  ")).toEqual({
      ok: true,
      body: "연락드렸습니다.\n예약 완료",
    })
  })

  it.each(["", "   ", null, 3])("비었거나 글자가 아니면 거부: %s", (input) => {
    expect(parseReplyBody(input).ok).toBe(false)
  })
})
