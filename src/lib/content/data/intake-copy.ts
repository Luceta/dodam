// 초진 접수 문구 코드 데이터(PRD 12-2 intake-copy). 2차에 초진접수 설정으로 옮긴다.
// 다음 접수 일시는 현재 게시판 고정 공지 원문 "11/10(화) 오전 11시"다(PRD 7-7). 화면 코드에는 날짜를 쓰지 않는다.
// 새 사이트가 이 접수를 받는지는 확인 필요 8번. formNotice 는 PRD 11-1 글쓰기 안내 원문이다.
import type { IntakeCopy } from "@/lib/content/types"
import { isoDateTime } from "@/lib/kst"

export const intakeCopy: IntakeCopy = {
  // 한국 시각 2026-11-10 11:00
  nextOpenAt: isoDateTime("2026-11-10T02:00:00.000Z"),
  // 마감 안내창의 {마감 안내문}. 현재 게시판 고정 공지 「초진 접수 신청 방법」 원문 문장이다
  closedNotice:
    "증상이 위급한 경우 빠르게 진료가 가능한 다른 병의원 진료를 바로 받으시기를 당부드립니다.",
  formNotice:
    "제목에는 개인정보를 쓰지 마세요 · 1명당 1건 · 고1 나이 청소년(2009년생)부터 · 토요일(주말)은 초진 진료가 어렵습니다",
  consentText: "[개인정보 수집·이용 동의 전문 — 확인 필요 4번]",
  // 동의 문구 버전. 문구가 정해지기 전이라 잠정 1
  consentVersion: 1,
}
