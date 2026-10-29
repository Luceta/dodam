// Task 005 상태 검토용 가짜 데이터. 실제 개인정보가 아니다.
// 문구는 와이어프레임(IntakeGFix·IntakeViewGFix·IntakeWriteG·NoticesG) 원문이다.
import type {
  AuthorIntakeLockedView,
  AuthorIntakeView,
  PublicId,
  PublicIntakeListItem,
} from "@/lib/intake/types";
import { isValidPublicId } from "@/lib/ids";
import { isoDateTime } from "@/lib/kst";

function publicId(value: string): PublicId {
  if (!isValidPublicId(value)) throw new Error(`잘못된 publicId: ${value}`);
  return value;
}

export const nextOpenLabel = "11월 10일(화) 오전 11시";

export const pinnedIntakeNotices = [
  {
    title:
      "9~10월 초진접수 마감 되었습니다. ★다음 초진 접수일은 11/10(화) 오전 11시 입니다.★",
    author: "DD정신과",
    date: "2026-09-20",
  },
  {
    title:
      "초진 신청 글 작성하실 때 꼭 비밀글로 체크하여 주시고, 제목에는 개인정보가 기재되지 않게 주의해 주시기 바랍니다.",
    author: "DD정신과",
    date: "2025-10-01",
  },
] as const;

export const intakeItems: readonly PublicIntakeListItem[] = [
  {
    publicId: publicId("Ab3dEf5hIj7lMn9pQr1tUv"),
    title: "초진 신청합니다",
    maskedAuthor: "김**",
    receivedAt: isoDateTime("2026-11-10T02:00:00.000Z"),
    status: "waiting",
    isSecret: true,
  },
  {
    publicId: publicId("Zy8xWv6uTs4rQp2oNm0lKj"),
    title: "초진 신청합니다",
    maskedAuthor: "박**",
    receivedAt: isoDateTime("2026-11-10T02:05:00.000Z"),
    status: "answered",
    isSecret: true,
  },
];

export const lockedView: AuthorIntakeLockedView = {
  publicId: intakeItems[0].publicId,
  title: "초진 신청합니다",
  status: "waiting",
};

// 와이어프레임의 [예시 값]
export const authorView: AuthorIntakeView = {
  publicId: intakeItems[0].publicId,
  title: "초진 신청합니다",
  status: "waiting",
  receivedAt: isoDateTime("2026-11-10T02:00:00.000Z"),
  name: "홍길동",
  residentIdFront7: "900101-1",
  phone: "010-0000-0000",
  memo: "종합심리검사 희망",
};

export const doctorOptions = [
  "1진료실 임미정 원장님",
  "2진료실 박미희 원장님",
  "3진료실 윤예인 원장님",
  "상관없음",
] as const;

export const notices = [
  { no: "고정", title: "[예시] 10월 진료 일정 안내", date: "2026-09-30" },
  { no: "고정", title: "[예시] 추석 연휴 휴진 안내", date: "2026-09-15" },
  { no: "3", title: "[공지 제목 — 관리자에서 등록]", date: "2026-08-26" },
  { no: "2", title: "[공지 제목 — 관리자에서 등록]", date: "2026-07-31" },
  { no: "1", title: "[공지 제목 — 관리자에서 등록]", date: "2026-06-30" },
] as const;
