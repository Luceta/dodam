// 주소에 쓰는 id 의 형식과 검증. REST 규격에 맞춘다.
// - 주소는 리소스의 안정적인 식별자를 쓴다.
// - 없는 id 와 형식이 잘못된 id 는 모두 404 로 같게 처리한다(400 으로 구분하지 않는다).
//   접수 글은 존재 여부가 새지 않아야 한다(PRD 13-1: 없는 publicId 와 틀린 비밀번호의 응답을 같게).
// 이 함수가 false 를 주면 호출하는 쪽은 notFound() 를 부른다.

import type { PublicId } from "./intake/types"

// ---------------------------------------------------------------------------
// 공지 id: /notices/[id]
// ---------------------------------------------------------------------------

/** 양의 정수 문자열. 앞자리 0 과 부호는 허용하지 않는다 */
export const NOTICE_ID_PATTERN = /^[1-9][0-9]*$/

/**
 * Postgres SERIAL(4바이트 정수)의 최댓값. Payload Postgres 어댑터의 기본 idType 이 serial 이다.
 * 이 값을 넘는 숫자는 DB 조회에서 오류가 나므로 형식 검사에서 먼저 걸러 404 로 보낸다.
 */
export const MAX_SERIAL_ID = 2_147_483_647

export function isValidNoticeId(value: string): boolean {
  return NOTICE_ID_PATTERN.test(value) && Number(value) <= MAX_SERIAL_ID
}

// ---------------------------------------------------------------------------
// 접수 글 publicId: Server Action 입력 검사, 예전 주소 /intake/[id] 의 형식 검사(Proxy, 2026-11-14부터 목록으로 보냄)
// ---------------------------------------------------------------------------

/**
 * 128비트 무작위 값을 base64url(패딩 없음)로 인코딩한 22자.
 * 순번은 쓰지 않는다(PRD 13-1: 추측 불가). 길이가 22자라 /intake/new 와 겹칠 수 없다.
 */
export const PUBLIC_ID_PATTERN = /^[A-Za-z0-9_-]{22}$/

export function isValidPublicId(value: string): value is PublicId {
  return PUBLIC_ID_PATTERN.test(value)
}
