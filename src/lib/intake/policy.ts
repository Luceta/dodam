// 글 비밀번호·시도 제한·열람 토큰의 정책 값(PRD 13-1). 근거가 없어 확인 필요 12번이고,
// 사용자 결정(2026-11-04)으로 아래 제안값을 잠정으로 쓴다. 값을 바꿀 때는 이 파일만 고친다.

/** 글 비밀번호 최소 길이(와이어프레임 예시 "4자리 이상") */
export const PASSWORD_MIN_LENGTH = 4

/** 연속 실패 허용 횟수. 이 횟수에 이르면 잠근다(와이어프레임 예시 "5번") */
export const MAX_FAILURES = 5

/** 잠금 시간(분) */
export const LOCK_MINUTES = 15

/** 글 하나에 대한 전체 실패 한도(접속 IP 와 상관없이 센다). IP 를 바꿔 가며 대입하는 것을 막는다 */
export const POST_MAX_FAILURES = 20

/** 글 단위 잠금 시간(분) */
export const POST_LOCK_MINUTES = 60

/** 비밀번호 확인 뒤 그 글 하나에 유효한 열람 토큰의 수명(분) */
export const VIEW_TOKEN_MINUTES = 30

/** 같은 접속 IP 의 새 글 제출 한도(확인 필요 18번 잠정): 10분에 3건, 하루에 10건 */
export const SUBMIT_LIMITS = [
  { limit: 3, minutes: 10 },
  { limit: 10, minutes: 24 * 60 },
] as const

/** 수정 저장을 열람 토큰으로 허용한다(저장 때 비밀번호를 다시 받지 않는다) */
export const SAVE_WITH_VIEW_TOKEN = true
