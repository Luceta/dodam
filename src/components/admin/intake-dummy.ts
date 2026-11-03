// Phase 2 더미: 1차 어드민 초진접수 조회·상세(PRD 11-2). 실제 개인정보가 아니다.
// 마스킹 값만 둔다. 원문(AdminIntakeRawContent)은 "원문 보기"를 누를 때만 서버가 복호화해 주는 값이라
// 더미에도 만들지 않는다(PRD 13-3). 마스킹 규칙은 확인 필요 10번이라 PRD 예시(홍*, 010-****-1234) 모양만 따른다.
// Task 016 에서 서버 조회(로그인·isActive 확인, 캐시 금지)로 바뀐다.
import { isValidPublicId } from "@/lib/ids"
import type {
  AdminIntakeDetail,
  AdminIntakeListItem,
  IntakeSettingsStored,
  PublicId,
} from "@/lib/intake/types"
import { isoDateTime } from "@/lib/kst"

function publicId(value: string): PublicId {
  if (!isValidPublicId(value)) throw new Error(`잘못된 publicId: ${value}`)
  return value
}

export const adminIntakeSettings: IntakeSettingsStored = { isOpen: true }

// 접수 일시 순(먼저 온 글이 위)
export const adminIntakeItems: readonly AdminIntakeListItem[] = [
  {
    publicId: publicId("Qw2eRt4yUi6oPa8sDf0gHj"),
    receivedAt: isoDateTime("2026-11-10T02:00:00.000Z"),
    title: "초진 신청합니다",
    maskedName: "홍*",
    maskedPhone: "010-****-1234",
    preferredDoctor: 1,
    isDuplicateSuspect: false,
    isEditedByAuthor: false,
  },
  {
    publicId: publicId("Zy8xWv6uTs4rQp2oNm0lKj"),
    receivedAt: isoDateTime("2026-11-10T02:00:30.000Z"),
    title: "초진 신청합니다",
    maskedName: "김*",
    maskedPhone: "010-****-5678",
    isDuplicateSuspect: false,
    isEditedByAuthor: true,
  },
  {
    publicId: publicId("Ab3dEf5hIj7lMn9pQr1tUv"),
    receivedAt: isoDateTime("2026-11-10T02:05:00.000Z"),
    title: "초진 신청합니다",
    maskedName: "홍*",
    maskedPhone: "010-****-1234",
    preferredDoctor: 3,
    isDuplicateSuspect: true,
    isEditedByAuthor: false,
  },
]

export const adminIntakeDetail: AdminIntakeDetail = {
  publicId: adminIntakeItems[1].publicId,
  title: adminIntakeItems[1].title,
  maskedName: adminIntakeItems[1].maskedName,
  maskedResidentIdFront7: "******-*",
  maskedPhone: adminIntakeItems[1].maskedPhone,
  hasMemo: true,
  receivedAt: adminIntakeItems[1].receivedAt,
  consentAgreed: true,
  consentAt: adminIntakeItems[1].receivedAt,
  consentVersion: 1,
  isEditedByAuthor: true,
  editedAt: isoDateTime("2026-11-11T05:30:00.000Z"),
}
