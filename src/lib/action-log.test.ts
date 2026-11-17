// 오류 로그(action-log.ts). DB 드라이버 오류는 실제 클래스로 검사한다(2026-11-16 재채점: 이름만 흉내 낸 가짜 오류가
// 실제 DrizzleQueryError 의 메시지 누출을 가렸다. 실제 클래스는 이름이 "Error" 그대로다).
import { DrizzleQueryError } from "@payloadcms/db-postgres/drizzle"
import type { Payload } from "payload"
import { describe, expect, it, vi } from "vitest"

import { logActionError } from "./action-log"

/** pg 의 DatabaseError 모양: 이름이 "error" 이고 코드가 있다 */
class DatabaseError extends Error {
  code = "23505"
  constructor(message: string) {
    super(message)
    this.name = "error"
  }
}

const secretTitle = "비밀 제목"
const passwordHash = "scrypt$abcdef"

function collect() {
  const error = vi.fn()
  return { error, payload: { logger: { error } } as unknown as Payload }
}

describe("logActionError", () => {
  it("우리가 던진 오류의 메시지와 원인을 남긴다", () => {
    const { error, payload } = collect()
    logActionError(
      payload,
      "접수 글 삭제",
      new Error("지우지 못함", { cause: new Error("연결 끊김") }),
    )
    expect(error).toHaveBeenCalledWith(
      "접수 글 삭제 실패: Error: 지우지 못함 (원인: Error: 연결 끊김)",
    )
  })

  it("실제 DrizzleQueryError 를 바로 넘기거나 감싸 넘겨도 쿼리와 값은 남기지 않는다", () => {
    const { error, payload } = collect()
    const pgError = new DatabaseError(
      `duplicate key value violates unique constraint (title)=(${secretTitle})`,
    )
    const queryError = new DrizzleQueryError(
      "insert into intake_requests (title, password_hash) values ($1, $2)",
      [secretTitle, passwordHash],
      pgError,
    )
    expect(queryError.name).toBe("Error")

    logActionError(payload, "접수 글 저장", queryError)
    logActionError(
      payload,
      "접수 글 저장",
      new Error("접수 글을 저장하지 못했습니다.", { cause: queryError }),
    )
    logActionError(payload, "접수 글 저장", pgError)

    expect(error.mock.calls.map(([line]) => line)).toEqual([
      "접수 글 저장 실패: DrizzleQueryError (code 23505)",
      "접수 글 저장 실패: Error: 접수 글을 저장하지 못했습니다. (원인: DrizzleQueryError (code 23505))",
      "접수 글 저장 실패: DatabaseError (code 23505)",
    ])
    for (const [line] of error.mock.calls) {
      expect(line).not.toContain(secretTitle)
      expect(line).not.toContain(passwordHash)
      expect(line).not.toContain("params")
      expect(line).not.toContain("insert into")
    }
  })

  it("운영 빌드에서 클래스 이름이 줄어도 오류 종류를 읽을 수 있다", () => {
    const { error, payload } = collect()
    // 번들이 클래스 이름을 줄인 상황(constructor.name "i")
    const minified = { i: class extends Error {} }.i
    Object.defineProperty(minified, "name", { value: "i" })
    const shortened = Object.assign(new minified("Failed query: … params: …"), {
      query: "select 1",
      params: [secretTitle],
    })
    logActionError(payload, "접수 글 저장", shortened)
    expect(error).toHaveBeenCalledWith("접수 글 저장 실패: DrizzleQueryError")
  })

  it("Error 가 아닌 값과 payload 가 없을 때도 남긴다", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    logActionError(undefined, "계정 만들기", "문자열 오류")
    expect(spy).toHaveBeenCalledWith("계정 만들기 실패: 알 수 없는 오류")
    spy.mockRestore()
  })
})
