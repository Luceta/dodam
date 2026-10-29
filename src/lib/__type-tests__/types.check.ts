// 타입 수준 검증 파일. 어디에서도 import 하지 않고 pnpm tsc --noEmit 으로만 확인한다.
// 각 @ts-expect-error 는 "여기서 오류가 나야 한다"는 뜻이다.
// 오류가 나지 않으면 tsc 가 "Unused '@ts-expect-error' directive" 로 실패한다.

import type { ContentProvider } from "../content/provider"
import type {
  IsoDateTime,
  KstTime,
  Notice,
  PublishedNotice,
} from "../content/types"
import { isValidPublicId } from "../ids"
import { isoDateTime } from "../kst"
import type {
  AdminIntakeDetail,
  AdminIntakeListItem,
  AdminIntakeRawContent,
  AuthorIntakeLockedView,
  AuthorIntakeView,
  EncryptedText,
  IntakeRequestStored,
  PublicId,
  PublicIntakeListItem,
} from "../intake/types"

// 1. 평문 string 을 암호화 필드에 대입할 수 없다
declare const plain: string
// @ts-expect-error 평문은 EncryptedText 가 아니다
export const encrypted: EncryptedText = plain

// 2. 일반 string 을 PublicId 로 쓸 수 없고, 검증 함수를 거치면 쓸 수 있다
// @ts-expect-error 검증 전 string 은 PublicId 가 아니다
export const unchecked: PublicId = plain
export function narrow(value: string): PublicId | undefined {
  return isValidPublicId(value) ? value : undefined
}

/**
 * T 에 키 K(유니언 가능) 중 하나라도 있으면 false, 모두 없으면 true.
 * 대괄호로 감싸 유니언이 분배되지 않게 한다(분배되면 일부만 있어도 boolean 이 되어 검사가 통과해 버린다).
 */
type HasNoKey<T, K extends PropertyKey> = [Extract<K, keyof T>] extends [never]
  ? true
  : false

// 3. 어느 응답 타입에도 민감한 필드가 없다. 각 상수에 true 를 대입할 수 있어야 통과한다
type Sensitive = "passwordHash" | "submissionKey" | "phoneHash" | "id"
export const publicListOk: HasNoKey<PublicIntakeListItem, Sensitive> = true
export const authorLockedOk: HasNoKey<AuthorIntakeLockedView, Sensitive> = true
export const authorViewOk: HasNoKey<AuthorIntakeView, Sensitive> = true
export const adminListOk: HasNoKey<AdminIntakeListItem, Sensitive> = true
export const adminDetailOk: HasNoKey<AdminIntakeDetail, Sensitive> = true
export const adminRawOk: HasNoKey<AdminIntakeRawContent, Sensitive> = true

// 위 검사가 실제로 잡는지 대조: 저장 모델에는 민감 필드가 있으므로 같은 검사가 실패해야 한다
// @ts-expect-error 저장 모델에는 passwordHash, submissionKey, phoneHash, id 가 있다
export const storedHasSensitive: HasNoKey<IntakeRequestStored, Sensitive> = true

// 4. 공개 목록 항목은 필수 필드를 빼먹을 수 없다
// @ts-expect-error title 이 빠졌다
export const missingTitle: PublicIntakeListItem = {
  publicId: "x".repeat(22) as PublicId,
  maskedAuthor: "김**",
  receivedAt: isoDateTime("2026-10-29T00:00:00.000Z"),
  status: "waiting",
  isSecret: true,
}

// 5. 공개 목록 항목에 이름 원문을 넣을 수 없다
export const leaksName: PublicIntakeListItem = {
  publicId: "x".repeat(22) as PublicId,
  title: "초진 접수",
  maskedAuthor: "김**",
  receivedAt: isoDateTime("2026-10-29T00:00:00.000Z"),
  status: "waiting",
  isSecret: true,
  // @ts-expect-error 공개 목록 항목에는 name 필드가 없다
  name: "김철수",
}

// 6. 날짜·시각은 검증 생성 함수를 거쳐야 한다
// @ts-expect-error 검증 전 string 은 IsoDateTime 이 아니다
export const rawInstant: IsoDateTime = plain
// @ts-expect-error 검증 전 string 은 KstTime 이 아니다
export const rawTime: KstTime = plain
export const checkedInstant: IsoDateTime = isoDateTime(
  "2026-10-02T15:00:00.000Z",
)

// 7. 초안 공지는 PublishedNotice 가 될 수 없다
declare const anyNotice: Notice
// @ts-expect-error status 가 "draft" 일 수 있는 Notice 는 PublishedNotice 가 아니다
export const draftAsPublished: PublishedNotice = anyNotice

// 8. getNotices 가 돌려주는 타입은 초안을 허용하지 않는다
type ProvidedNotice = Awaited<ReturnType<ContentProvider["getNotices"]>>[number]
// @ts-expect-error 조회 함수 반환 타입이 Notice 이면 초안이 들어가므로 이 줄이 오류여야 한다
export const providedDraft: ProvidedNotice = anyNotice
