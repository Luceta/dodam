import type { Payload } from "payload"

// Server Action 이 실패를 삼키기 전에 원인을 서버 로그에 남긴다(2026-11-16 리뷰: catch {} 가 로그 없이 실패를 버려
// 운영에서 삭제·답변·계정 변경이 왜 안 됐는지 알 수 없었다).
// 입력값·개인정보는 담지 않는다. 오류 이름·메시지와 원인(cause)만 남긴다. 우리가 던지는 오류 문구에는 입력값이 없다.

function describe(error: unknown): string {
  if (!(error instanceof Error)) return "알 수 없는 오류"
  const cause =
    error.cause instanceof Error
      ? ` (원인: ${error.cause.name}: ${error.cause.message})`
      : ""
  return `${error.name}: ${error.message}${cause}`
}

/** `what` 은 "접수 글 삭제"처럼 무슨 일이었는지. payload 가 아직 없으면(auth 전) console 에 남긴다 */
export function logActionError(
  payload: Payload | undefined,
  what: string,
  error: unknown,
): void {
  const line = `${what} 실패: ${describe(error)}`
  if (payload) payload.logger.error(line)
  else console.error(line)
}
