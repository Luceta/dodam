// Phase 2 더미: 초진 접수 목록·글 보기용 가짜 값. 실제 개인정보가 아니다.
// Task 014 에서 마감 스위치(intake-settings)와 접수 글 조회로 바뀐다. 타입은 src/lib/intake/types.ts 그대로다.
import { notices } from "@/lib/content/data/notices";
import { isValidPublicId } from "@/lib/ids";
import type {
  AuthorIntakeLockedView,
  AuthorIntakeView,
  IntakeSettingsStored,
  PublicId,
  PublicIntakeListItem,
} from "@/lib/intake/types";
import { isoDateTime } from "@/lib/kst";

function publicId(value: string): PublicId {
  if (!isValidPublicId(value)) throw new Error(`잘못된 publicId: ${value}`);
  return value;
}

// 마감 스위치 값. 열림이면 글쓰기는 /intake/new, 마감이면 마감 안내창이다.
// 마감 상태 화면은 /dev/screen-states 에서 본다.
export const intakeSettings: IntakeSettingsStored = { isOpen: true };

// 게시판 위 고정 공지(구분 "초진접수")
export const pinnedIntakeNotices = notices.filter(
  (notice) => notice.category === "intake" && notice.isPinned,
);

// 1차에는 처리 상태를 바꾸는 기능이 없어 모두 "답변대기"다(PRD 13-2). 상태 칸 노출은 잠정(확인 필요 19번).
// 순서는 더미 그대로 그린다. 정렬 기준은 Task 014 에서 조회와 함께 정한다.
export const intakeItems: readonly PublicIntakeListItem[] = [
  {
    publicId: publicId("Ab3dEf5hIj7lMn9pQr1tUv"),
    title: "초진 신청합니다",
    maskedAuthor: "김**",
    receivedAt: isoDateTime("2026-11-10T02:05:00.000Z"),
    status: "waiting",
    isSecret: true,
  },
  {
    publicId: publicId("Zy8xWv6uTs4rQp2oNm0lKj"),
    title: "초진 신청합니다",
    maskedAuthor: "박**",
    receivedAt: isoDateTime("2026-11-10T02:00:00.000Z"),
    status: "waiting",
    isSecret: true,
  },
  {
    publicId: publicId("Qw2eRt4yUi6oPa8sDf0gHj"),
    title: "초진 신청합니다",
    maskedAuthor: "이**",
    receivedAt: isoDateTime("2026-11-10T02:00:00.000Z"),
    status: "waiting",
    isSecret: true,
  },
];

export const PAGE_SIZE = 10;

// 글 보기 1단계(비밀번호 확인 전)
export const lockedView: AuthorIntakeLockedView = {
  publicId: intakeItems[0].publicId,
  title: intakeItems[0].title,
  status: intakeItems[0].status,
  isSecret: true,
};

// 글 보기 2단계·수정 모드에 채우는 값. 와이어프레임 IntakeViewGFix 의 [예시 값]이다(실제 개인정보 아님).
export const authorView: AuthorIntakeView = {
  publicId: intakeItems[0].publicId,
  title: intakeItems[0].title,
  status: intakeItems[0].status,
  receivedAt: intakeItems[0].receivedAt,
  name: "홍길동",
  residentIdFront7: "900101-1",
  phone: "010-0000-0000",
  memo: "종합심리검사 희망",
  editCount: 0,
  isSecret: true,
};

// 글 보기 2단계의 "작성자가 고친 글" 상태 검토용(/dev/screen-states)
export const editedAuthorView: AuthorIntakeView = {
  ...authorView,
  editedAt: isoDateTime("2026-11-11T05:30:00.000Z"),
  editCount: 1,
};
