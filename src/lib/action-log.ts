import type { Payload } from "payload"

// Server Action 이 실패를 삼키기 전에 원인을 서버 로그에 남긴다(2026-11-16 리뷰: catch {} 가 로그 없이 실패를 버려
// 운영에서 삭제·답변·계정 변경이 왜 안 됐는지 알 수 없었다).
// 입력값·개인정보는 담지 않는다. DB 드라이버의 오류 메시지에는 실패한 쿼리와 값(제목 평문, 비밀번호 해시 등)이
// 그대로 실린다. drizzle 의 DrizzleQueryError 는 이름을 바꾸지 않아 이름이 "Error" 이고, pg 의 DatabaseError 는 이름이 "error" 다.
// 그래서 이름이 아니라 프로토타입으로 가른다: 우리가 `new Error("…")` 로 던진 순수 Error 만 메시지를 남기고,
// 그 밖의 오류(드라이버·Payload·하위 클래스)는 클래스 이름과 pg 오류 코드만 남긴다.

/** 우리 코드가 던진 순수 Error 인지(하위 클래스가 아님) */
const isPlainError = (error: Error) =>
  Object.getPrototypeOf(error) === Error.prototype

/** pg 오류 코드(예: 23505). drizzle 오류는 원인(pg 오류)에 코드가 있다 */
function codeOf(error: Error): string | undefined {
  const own = (error as { code?: unknown }).code
  if (typeof own === "string") return own
  const cause = (error.cause as { code?: unknown } | undefined)?.code
  return typeof cause === "string" ? cause : undefined
}

/**
 * 오류 종류 이름. 운영 빌드는 클래스 이름을 줄이므로(constructor.name 이 "i" 같은 한 글자) 아는 모양은 이름을 직접 붙인다:
 * drizzle 쿼리 오류는 query·params 를 가진다, pg 오류는 이름이 "error" 이고 코드가 있다
 */
function labelOf(error: Error): string {
  if ("query" in error && "params" in error) return "DrizzleQueryError"
  if (error.name === "error" && codeOf(error)) return "DatabaseError"
  if (error.name && error.name !== "Error") return error.name
  return error.constructor.name || "Error"
}

function describe(error: unknown): string {
  if (!(error instanceof Error)) return "알 수 없는 오류"
  if (isPlainError(error)) return `Error: ${error.message}`
  const code = codeOf(error)
  return `${labelOf(error)}${code ? ` (code ${code})` : ""}`
}

/** `what` 은 "접수 글 삭제"처럼 무슨 일이었는지. payload 가 아직 없으면(auth 전) console 에 남긴다 */
export function logActionError(
  payload: Payload | undefined,
  what: string,
  error: unknown,
): void {
  // 우리가 감싸 던진 오류면 원인 한 단계까지만 같은 규칙으로 남긴다
  const cause =
    error instanceof Error && isPlainError(error) && error.cause !== undefined
      ? ` (원인: ${describe(error.cause)})`
      : ""
  const line = `${what} 실패: ${describe(error)}${cause}`
  if (payload) payload.logger.error(line)
  else console.error(line)
}
