import type { Payload } from "payload"
import { describe, expect, it, vi } from "vitest"

import { logActionError } from "./action-log"

/** drizzle 의 쿼리 오류 모양: 메시지에 실패한 SQL 과 값이 실린다 */
class DrizzleQueryError extends Error {
  constructor() {
    super("Failed query: insert into ... params: 점검 제목,hash$abc")
    this.name = "DrizzleQueryError"
  }
}

describe("logActionError", () => {
  it("무슨 일이었는지와 우리가 던진 오류의 메시지·원인을 payload 로그에 남긴다", () => {
    const error = vi.fn()
    const payload = { logger: { error } } as unknown as Payload
    logActionError(
      payload,
      "접수 글 삭제",
      new Error("지우지 못함", { cause: new Error("연결 끊김") }),
    )
    expect(error).toHaveBeenCalledWith(
      "접수 글 삭제 실패: Error: 지우지 못함 (원인: Error: 연결 끊김)",
    )
  })

  it("DB 드라이버 오류는 이름과 pg 코드만 남기고 쿼리 값이 실린 메시지는 남기지 않는다", () => {
    const error = vi.fn()
    const payload = { logger: { error } } as unknown as Payload
    const pgError = Object.assign(new Error("duplicate key … (title)=(점검)"), {
      name: "error",
      code: "23505",
    })
    logActionError(payload, "접수 글 저장", new DrizzleQueryError())
    logActionError(
      payload,
      "접수 글 저장",
      new Error("접수 글을 저장하지 못했습니다.", { cause: pgError }),
    )
    expect(error).toHaveBeenNthCalledWith(
      1,
      "접수 글 저장 실패: DrizzleQueryError: (메시지 생략)",
    )
    expect(error).toHaveBeenNthCalledWith(
      2,
      "접수 글 저장 실패: Error: 접수 글을 저장하지 못했습니다. (원인: error: code 23505)",
    )
    for (const call of error.mock.calls) {
      expect(String(call[0])).not.toContain("점검")
      expect(String(call[0])).not.toContain("params")
    }
  })

  it("Error 가 아닌 값과 payload 가 없을 때도 남긴다", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    logActionError(undefined, "계정 만들기", "문자열 오류")
    expect(spy).toHaveBeenCalledWith("계정 만들기 실패: 알 수 없는 오류")
    spy.mockRestore()
  })
})
