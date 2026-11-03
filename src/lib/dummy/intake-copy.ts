// Phase 2 더미: 초진 접수 문구(PRD 12-2 intake-copy). 1차에는 코드 고정 값이고 2차에 초진접수 설정으로 옮긴다.
// 홈 첫 화면과 초진 접수 목록·글쓰기가 같은 값을 읽는다. 화면 코드에 날짜를 직접 쓰지 않는다(PRD 7-7).
// formNotice 는 PRD 11-1 글쓰기 안내 원문이고, 원문이 없는 문구는 [대괄호] 자리 표시다.
import type { IntakeCopy } from "@/lib/content/types"
import { isoDateTime } from "@/lib/kst"

export const intakeCopy: IntakeCopy = {
  nextOpenAt: isoDateTime("2026-11-02T01:00:00.000Z"),
  // 마감 안내창의 {마감 안내문}. 원문이 없다(확인 필요 30번)
  closedNotice: "[마감 안내문 — 확인 필요 30번]",
  formNotice:
    "제목에는 개인정보를 쓰지 마세요 · 1명당 1건 · 고1 나이 청소년(2009년생)부터 · 토요일(주말)은 초진 진료가 어렵습니다",
  consentText: "[개인정보 수집·이용 동의 전문 — 확인 필요 4번]",
  // 동의 문구 버전. 문구가 정해지기 전이라 잠정 1
  consentVersion: 1,
}
