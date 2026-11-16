// PRD 12-1·12-3 초진 접수 DB 모델과 화면별 응답 타입.
// 서버 전용 타입이다. 클라이언트 컴포넌트에서 저장 모델(`*Stored`)을 import 하지 않는다.
// Payload 컬렉션은 Task 012·016 에서 만들고, 여기서는 필드 계약만 정한다.
// 날짜시간은 DB 가 돌려주는 UTC ISO 문자열 그대로이고 화면에 보일 때만 KST 로 바꾼다(content/types.ts 의 IsoDateTime).

import type { IsoDateTime } from "../content/types"

// ---------------------------------------------------------------------------
// 기본 타입
// ---------------------------------------------------------------------------

/**
 * AES-256-GCM 으로 암호화한 값(IV·인증 태그 포함 문자열).
 * 브랜드 타입이라 평문 string 을 그대로 대입할 수 없다. 암호화 함수의 반환값만 이 타입이 된다(PRD 13-1).
 */
export type EncryptedText = string & { readonly __brand: "EncryptedText" }

/**
 * 공개 주소용 추측 불가 식별자(128비트 무작위 base64url 22자). 내부 숫자 id 와 섞이지 않게 브랜드를 둔다.
 * 형식 검증은 Task 004-3 의 isValidPublicId.
 */
export type PublicId = string & { readonly __brand: "PublicId" }

/** 처리 상태. 답변대기 / 답변완료. 1차에는 항상 "waiting"(변경 기능은 2차) */
export type IntakeStatus = "waiting" | "answered"

/** 직원 역할. 원장 / 관리자 / 직원. 1차 기능에는 차이가 없고 2차 메뉴 제한용 */
export type StaffRole = "director" | "manager" | "staff"

// ---------------------------------------------------------------------------
// 저장 모델 (DB 에 있는 모양). access 는 전부 false, 서버 코드만 읽고 쓴다.
// ---------------------------------------------------------------------------

/** intake-requests (초진 접수 글) — F013, F030. 삭제하지 않는다 */
export type IntakeRequestStored = {
  /** DB 가 부여한 내부 id. 공개 주소·폼·응답에 내보내지 않는다 */
  id: number
  publicId: PublicId
  /** 목록에 보이므로 암호화하지 않는다(개인정보 입력 금지 안내) */
  title: string
  /** 비밀글. 기본 true, 해제 불가(잠정, 확인 필요 19번) */
  isSecret: boolean
  /** scrypt + 글마다 다른 salt. 원문 저장 금지 */
  passwordHash: string
  receivedAt: IsoDateTime
  name: EncryptedText
  residentIdFront7: EncryptedText
  phone: EncryptedText
  /** 정규화한 전화번호의 HMAC(암호화 키와 다른 키). 중복 확인·관리자 전체 번호 찾기용 */
  phoneHash: string
  /** 전화번호 뒷자리 4자리의 HMAC. 관리자 뒷자리 찾기용(이 칸이 생기기 전 글은 처음 찾을 때 채운다) */
  phoneLast4Hash?: string
  /** 주민등록번호 앞 6자리(생년월일)의 HMAC. 관리자 생년월일 찾기용 */
  birthDateHash?: string
  /** 희망하는 의사의 진료실 번호. 없으면 "상관없음" */
  preferredDoctor?: number
  memo?: EncryptedText
  consentAgreed: boolean
  consentAt: IsoDateTime
  consentVersion: number
  status: IntakeStatus
  /** 같은 전화번호의 글이 있으면 true(잠정) */
  isDuplicateSuspect: boolean
  /** 중복 제출 방지 멱등 키. 같은 키는 한 번만 저장 */
  submissionKey: string
  editedAt?: IsoDateTime
  editCount: number
  /**
   * 병원 답변(사용자 결정 2026-11-14: 현재 홈페이지처럼 직원이 글에 답하면 답변완료). 글 하나에 하나, 고치고 지울 수 있다.
   * 환자 이름·예약 일시 같은 개인정보가 들어갈 수 있어 이름·전화번호처럼 암호화한다
   */
  replyBody?: EncryptedText
  repliedAt?: IsoDateTime
  /** 답변한 직원 계정. 계정을 지우면 비고(ON DELETE SET NULL) 이름은 repliedByName 에 남는다 */
  repliedBy?: number
  repliedByName?: string
}

/** 화면에 보이는 병원 답변. 작성자는 비밀번호 확인 뒤(2단계)에만, 직원은 상세 화면에서 본다 */
export type IntakeReply = {
  body: string
  repliedAt: IsoDateTime
}

/** intake-request-revisions (수정 이력) — F013. 삭제하지 않는다 */
export type IntakeRequestRevisionStored = {
  id: number
  /** 원본 글의 내부 id */
  request: number
  editedAt: IsoDateTime
  /** 수정 전 제목·이름·주민등록번호 앞 7자리·전화번호·희망 의사·메모를 합쳐 암호화한 값 */
  previousContent: EncryptedText
}

/** intake-rate-limits (글 비밀번호 시도 제한) — F013(잠정). IP 평문은 저장하지 않는다 */
export type IntakeRateLimitStored = {
  id: number
  /** (publicId, 접속 IP 의 HMAC)을 합친 값. 중복 불가 */
  key: string
  failCount: number
  windowStartedAt: IsoDateTime
  /** 잠금 해제 시각. 없으면 잠기지 않음 */
  lockedUntil?: IsoDateTime
}

/** intake-settings (접수 마감 스위치, Global) — F013, F027(부분). 1차에는 isOpen 하나만 둔다 */
export type IntakeSettingsStored = {
  /** 열림(true) / 마감(false). 마감은 새 글 작성만 막는다 */
  isOpen: boolean
}

/** users 컬렉션에 더하는 필드(email 은 기존) — F020(부분) */
export type StaffUserExtraFields = {
  name: string
  role: StaffRole
  /** 퇴사자 차단. 1차부터 모든 접근에서 검사한다 */
  isActive: boolean
}

/** audit-logs (열람 한 줄 기록) — F032(부분). 글 내용과 전화번호 해시는 넣지 않는다 */
export type AuditLogStored = {
  id: number
  occurredAt: IsoDateTime
  /** 계정의 users.id. 계정을 지우면 비어 있다 */
  actor: number | null
  /** 볼 때의 계정 이름·이메일(계정을 지워도 남는다) */
  actorName?: string
  actorEmail?: string
  /** 글의 intake-requests.id. 글을 지웠거나 전체 삭제 기록이면 비어 있다 */
  request: number | null
  /** 글 삭제·전체 삭제에서 지운 글 수 */
  itemCount?: number
}

// ---------------------------------------------------------------------------
// 응답 타입 — 화면별로 필요한 필드만 담는다.
// 네 타입은 서로 구조를 공유하지 않는 별도 타입이다.
// 어느 응답에도 passwordHash, submissionKey, phoneHash, 내부 숫자 id 를 넣지 않는다.
// 어드민도 글을 publicId 로 가리키고, 서버가 내부 id 로 바꿔 audit-logs 에 기록한다.
// ---------------------------------------------------------------------------

/** 공개 접수 목록의 한 줄. 작성자 이름은 가려서 내려보낸다(예: "김**") */
export type PublicIntakeListItem = {
  publicId: PublicId
  title: string
  maskedAuthor: string
  receivedAt: IsoDateTime
  status: IntakeStatus
  /** 비밀글 잠금 표시용(PRD 11-1) */
  isSecret: boolean
}

/** 글 보기 1단계(비밀번호 확인 전). 제목·상태만 보이고 작성자는 가린다 */
export type AuthorIntakeLockedView = {
  publicId: PublicId
  title: string
  status: IntakeStatus
  isSecret: boolean
  /** 비밀글이 아닐 때만: 누구나 보는 기타 특이사항. 이름·생년월일·전화번호는 여기 없다 */
  memo?: string
  /** 비밀글이 아닐 때만: 희망 의사 진료실 번호(없으면 상관없음). 공개글은 목록에서 펼쳐 보인다(사용자 결정 2026-11-16) */
  preferredDoctor?: number
  /** 비밀글이 아닐 때만: 병원 답변. 공개글은 답변도 누구에게나 보인다(사용자 결정 2026-11-16) */
  reply?: IntakeReply
}

/** 글 보기 2단계(비밀번호 확인 후). 작성자 본인 글의 복호화한 내용. 캐시 금지 */
export type AuthorIntakeView = {
  publicId: PublicId
  title: string
  status: IntakeStatus
  receivedAt: IsoDateTime
  name: string
  residentIdFront7: string
  phone: string
  preferredDoctor?: number
  memo?: string
  editedAt?: IsoDateTime
  /** 수정 횟수. 수정 폼이 열 때의 값을 돌려보내 동시 수정 충돌을 알아낸다 */
  editCount: number
  isSecret: boolean
  /** 병원 답변. 없으면 답변대기 */
  reply?: IntakeReply
}

/** 1차 어드민 목록의 한 줄. 이름·전화번호는 마스킹 값(규칙은 확인 필요 10번) */
export type AdminIntakeListItem = {
  publicId: PublicId
  receivedAt: IsoDateTime
  title: string
  /** 예: "홍*" */
  maskedName: string
  /** 예: "010-****-1234" */
  maskedPhone: string
  preferredDoctor?: number
  /** 같은 전화번호 글 수(이 글 포함). 2 이상이면 중복이다. 볼 때마다 다시 센다 */
  samePhoneCount: number
  isEditedByAuthor: boolean
  /** 답변대기·답변완료 */
  status: IntakeStatus
}

/** 1차 어드민 상세의 기본 화면(마스킹 상태). 원문은 AdminIntakeRawContent 로 따로 받는다 */
export type AdminIntakeDetail = {
  publicId: PublicId
  title: string
  /** 비밀글이면 작성자만, 아니면(공개글) 누구나 본문과 병원 답변을 본다(사용자 결정 2026-11-16) */
  isSecret: boolean
  maskedName: string
  maskedResidentIdFront7: string
  maskedPhone: string
  preferredDoctor?: number
  /** 메모는 마스킹 값을 만들지 않고 있는지만 알린다 */
  hasMemo: boolean
  receivedAt: IsoDateTime
  consentAgreed: boolean
  consentAt: IsoDateTime
  consentVersion: number
  isEditedByAuthor: boolean
  editedAt?: IsoDateTime
  /** 같은 전화번호 글 수(이 글 포함). 2 이상이면 중복이다 */
  samePhoneCount: number
  status: IntakeStatus
  /** 병원 답변과 답변한 사람(처리자)·답변 일시(처리 일시). 직원이 쓴 글이라 원문 보기 없이 보인다 */
  reply?: IntakeReply & { repliedByName: string }
}

/**
 * 작성자 수정 이력 한 건: 그 수정 전의 내용(PRD 17-2 초진접수 상세 2차, F030).
 * "수정 이력 보기"를 눌렀을 때만 서버가 복호화해 담고, 먼저 감사 로그에 남긴다(원문 보기와 같다)
 */
export type AdminIntakeRevision = {
  editedAt: IsoDateTime
  title: string
  name: string
  residentIdFront7: string
  phone: string
  preferredDoctor?: number
  memo?: string
}

/**
 * "원문 보기"를 눌렀을 때만 서버가 복호화해 이 응답에 담는다(캐시 금지).
 * 화면을 열 때 audit-logs 에 한 줄을 남긴다(PRD 13-3).
 */
export type AdminIntakeRawContent = {
  publicId: PublicId
  name: string
  residentIdFront7: string
  phone: string
  memo?: string
}
