// 병원 답변 입력 검증(사용자 결정 2026-11-14: 직원이 글에 답하면 답변완료). DB 를 보지 않는 순수 함수라 단위 테스트로 확인한다.
// 앞뒤 공백을 지우고, 비어 있으면 거부한다(빈 답변으로 답변완료가 되지 않게). 글자 수 제한은 근거가 없어 두지 않는다.
export type ParsedReply =
  { ok: true; body: string } | { ok: false; message: string }

export function parseReplyBody(input: unknown): ParsedReply {
  const body = typeof input === "string" ? input.trim() : ""
  return body
    ? { ok: true, body }
    : { ok: false, message: "답변을 입력해 주세요." }
}
