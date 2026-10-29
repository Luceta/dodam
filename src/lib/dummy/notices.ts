// Phase 2 더미: 공지(구분 "일반"). 제목·본문은 자리 표시이고 실제 값은 Task 009·011 이다.
// 1번은 팝업 예시(PRD 11-1 "10월 진료 안내")를 따른다.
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
]
