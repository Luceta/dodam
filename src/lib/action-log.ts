import type { Payload } from "payload"

// Server Action 이 실패를 삼키기 전에 원인을 서버 로그에 남긴다(2026-11-16 리뷰: catch {} 가 로그 없이 실패를 버려
// 운영에서 삭제·답변·계정 변경이 왜 안 됐는지 알 수 없었다).
// 입력값·개인정보는 담지 않는다. DB 드라이버(drizzle·pg)의 오류 메시지에는 실패한 쿼리와 값(제목 평문, 비밀번호 해시 등)이
// 그대로 실리므로 메시지는 우리가 던진 평범한 Error(이름이 "Error")일 때만 남기고, 그 밖에는 오류 이름과 pg 오류 코드만 남긴다.

function describe(error: unknown): string {
  if (!(error instanceof Error)) return "알 수 없는 오류"
  const code = (error as { code?: unknown }).code
  const detail =
    error.name === "Error"
      ? error.message
      : typeof code === "string"
        ? `code ${code}`
        : "(메시지 생략)"
  return `${error.name}: ${detail}`
}

/** `what` 은 "접수 글 삭제"처럼 무슨 일이었는지. payload 가 아직 없으면(auth 전) console 에 남긴다 */
export function logActionError(
  payload: Payload | undefined,
  what: string,
  error: unknown,
): void {
  const cause =
    error instanceof Error && error.cause !== undefined
      ? ` (원인: ${describe(error.cause)})`
      : ""
  const line = `${what} 실패: ${describe(error)}${cause}`
  if (payload) payload.logger.error(line)
  else console.error(line)
}
