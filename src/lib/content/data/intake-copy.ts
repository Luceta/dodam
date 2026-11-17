// 초진 접수 문구 코드 데이터(PRD 12-2 intake-copy).
// 다음 접수 일시와 마감 안내문은 직원이 관리자 초진접수 화면에서 고친다(intake-settings, 사용자 결정 2026-11-14:
// 2개월마다 바뀌어 코드 고정으로는 운영할 수 없다). 여기 값은 DB 가 비어 있을 때 쓰는 기본값이다(payload-source.ts toIntakeCopy).
// 새 사이트가 이 접수를 받는지는 확인 필요 8번. formNotice 는 PRD 11-1 글쓰기 안내 원문이다.
import type { IntakeCopy } from "@/lib/content/types"

export const intakeCopy: IntakeCopy = {
  // 정해진 다음 접수 일시가 없으면 "다음 초진 접수" 줄을 숨긴다
  nextOpenAt: null,
  // 마감 안내창의 {마감 안내문} 기본값. 현재 게시판 고정 공지 「초진 접수 신청 방법」 원문 문장이다
  closedNotice:
    "증상이 위급한 경우 빠르게 진료가 가능한 다른 병의원 진료를 바로 받으시기를 당부드립니다.",
  formNotice:
    "제목에는 개인정보를 쓰지 마세요 · 1명당 1건 · 고1 나이 청소년(2009년생)부터 · 토요일(주말)은 초진 진료가 어렵습니다",
  consentText: "[개인정보 수집·이용 동의 전문 — 확인 필요 4번]",
  // 동의 문구 버전. 문구가 정해지기 전이라 잠정 1
  consentVersion: 1,
}
