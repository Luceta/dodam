// Phase 2 더미: 병원 기본정보(PRD 7-6). Task 009 에서 ContentProvider.getClinicInfo 로 바뀐다.
// 대표자·사업자등록번호는 값이 없어 비워 둔다(확인 필요 16번).
import type { ClinicInfo } from "@/lib/content/types"

export const clinicInfo: ClinicInfo = {
  clinicNames: ["도담정신건강의학과", "도담마음성장연구소"],
  phone: "031-897-5333",
  address: "경기도 용인시 기흥구 죽전로20 누리에뜰 A동 303호",
  transit:
    "분당선 죽전역 2번 출구에서 10분 도보 / 마을버스 50번, 24번 / 일반버스 660번",
  parking: "주차 가능",
  kakaoChannels: [
    { name: "의원", url: "https://pf.kakao.com/_PKIls" },
    { name: "연구소", url: "https://pf.kakao.com/_xnxgxiSn" },
  ],
  snsLinks: [
    { name: "블로그", url: "https://blog.naver.com/jj_dodam" },
    { name: "인스타그램", url: "https://www.instagram.com/dodam_mind" },
    { name: "글쓰는 진료실", url: "https://blog.naver.com/linmeii3" },
  ],
  blogRssUrl: "",
  mapLinks: [],
  footerText: "© 2026 LucasK. All rights reserved.",
}

// 모바일 메뉴의 평일 진료시간 한 줄(PRD 7-6)
export const weekdayHoursLine = "평일 오전 10:00 - 오후 07:00"

// 홈 하단 문의 영역의 진료시간 한 줄(PRD 7-6)
export const hoursSummaryLine =
  "월~금 오전 10:00 - 오후 07:00 · 토 오전 09:00 - 오후 01:00"

// 오시는 길 진료시간표(PRD 7-6)
export const hoursTable = [
  { label: "월~금", value: "오전 10:00 - 오후 07:00" },
  { label: "토요일", value: "오전 09:00 - 오후 01:00 (점심시간 없음)" },
  { label: "점심시간", value: "오후 01:00 - 오후 02:30" },
  { label: "휴진", value: "일요일, 공휴일" },
] as const
