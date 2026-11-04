// 공지 코드 데이터. 일반 공지는 PRD 7장에 원문이 없어 두지 않는다(사용자 결정 2026-11-03).
// 초진접수 고정 공지 3건은 현재 게시판 공지 제목·게시일 그대로다(PRD 7-1, 7-7).
// 본문 원문은 저장소에 없고, 원문의 게시판 운영 방식 문구(글 처리)는 새 사이트 결정과 달라 확인 필요 30번으로 둔다.
// id 는 2차 Payload 이전 때 DB id 가 되므로 한 번 정한 값을 바꾸지 않는다.
import type { Notice } from "@/lib/content/types"
import { isoDateTime } from "@/lib/kst"

export const notices: readonly Notice[] = [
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
  id: index + 1,
  title,
  body: "[현재 게시판 공지 본문 원문 — 확인 필요 30번]",
  category: "intake",
  isPinned: true,
  status: "published",
  publishedAt: isoDateTime(publishedAt),
}))
