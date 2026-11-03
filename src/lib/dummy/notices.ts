// Phase 2 더미: 공지. 구분 "일반"은 공지사항 목록, "초진접수"는 초진 접수 게시판 위에 고정 표시한다(PRD 11-1).
// 일반 공지의 제목·본문은 자리 표시이고 실제 값은 Task 009·011 이다. 1번은 팝업 예시(PRD 11-1 "10월 진료 안내")를 따른다.
import type { Notice } from "@/lib/content/types"
import { isoDateTime } from "@/lib/kst"

export const notices: readonly Notice[] = [
  {
    id: 1,
    title: "10월 진료 안내",
    body: "공지 본문",
    category: "general",
    isPinned: true,
    status: "published",
    publishedAt: isoDateTime("2026-09-29T15:00:00.000Z"),
  },
  ...Array.from({ length: 11 }, (_, index): Notice => {
    const id = index + 2
    return {
      id,
      title: `공지 제목 ${id}`,
      body: "공지 본문",
      category: "general",
      isPinned: false,
      status: "published",
      publishedAt: isoDateTime(
        `2026-09-${String(28 - index).padStart(2, "0")}T00:00:00.000Z`,
      ),
    }
  }),
  // 초진접수 고정 공지 3건: 제목·게시일은 현재 게시판 공지(와이어프레임 IntakeGFix 표) 그대로다.
  // 본문 원문은 저장소에 없다. 원문의 게시판 운영 방식 문구(글 처리)는 새 사이트 결정과 달라 확인 필요 30번으로 둔다(PRD 7-7).
  ...[
    {
      title:
        "9~10월 초진접수 마감 되었습니다. ★다음 초진 접수일은 11/10(화) 오전 11시 입니다.★",
      publishedAt: "2026-09-19T15:00:00.000Z",
    },
    {
      title:
        "초진 신청 글 작성하실 때 꼭 비밀글로 체크하여 주시고, 제목에는 개인정보가 기재되지 않게 주의해 주시기 바랍니다.",
      publishedAt: "2025-09-30T15:00:00.000Z",
    },
    {
      title: "초진 접수 신청 방법(양식참고부탁드립니다)",
      publishedAt: "2025-09-30T15:00:00.000Z",
    },
  ].map(({ title, publishedAt }, index): Notice => ({
    id: index + 13,
    title,
    body: "[현재 게시판 공지 본문 원문 — 확인 필요 30번]",
    category: "intake",
    isPinned: true,
    status: "published",
    publishedAt: isoDateTime(publishedAt),
  })),
]
