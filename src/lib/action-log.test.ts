import type { Payload } from "payload"
import { describe, expect, it, vi } from "vitest"

import { logActionError } from "./action-log"

describe("logActionError", () => {
  it("무슨 일이었는지와 오류 이름·메시지·원인을 payload 로그에 남긴다", () => {
    const error = vi.fn()
    const payload = { logger: { error } } as unknown as Payload
    logActionError(
      payload,
      "접수 글 삭제",
      new Error("지우지 못함", { cause: new TypeError("연결 끊김") }),
    )
    expect(error).toHaveBeenCalledWith(
      "접수 글 삭제 실패: Error: 지우지 못함 (원인: TypeError: 연결 끊김)",
    )
  })

  it("Error 가 아닌 값과 payload 가 없을 때도 남긴다", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    logActionError(undefined, "계정 만들기", "문자열 오류")
    expect(spy).toHaveBeenCalledWith("계정 만들기 실패: 알 수 없는 오류")
    spy.mockRestore()
  })
})
