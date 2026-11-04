// 요일별 상담 표(PRD 7-3, 와이어프레임 상담진 2안 CounselorE2*): 상담사 × 월~토. 화면 배치용 값이라 이 경로에 둔다.
// services 는 2안의 담당 줄("심리검사 · 심리상담")과 다른 선생님 카드 줄에 쓴다. 7-3 요일 문구에서
// "검사"가 있는 분만 심리검사를 넣었다. 상담 시간·예약 방법은 확인 필요 35번.
export const counselingWeekdays = ["월", "화", "수", "목", "금", "토"] as const;

export const counselingMatrix = [
  {
    memberId: 4,
    dayLabel: "월·금요일",
    services: ["심리검사", "심리상담"],
    days: { 월: "검사·상담", 금: "검사·상담" },
  },
  {
    memberId: 5,
    dayLabel: "화·목요일",
    services: ["심리상담"],
    days: { 화: "상담", 목: "상담" },
  },
  {
    memberId: 6,
    dayLabel: "수·금·토요일",
    services: ["심리상담"],
    days: { 수: "상담", 금: "상담", 토: "상담" },
  },
] as const satisfies readonly {
  memberId: number;
  dayLabel: string;
  services: readonly string[];
  days: Partial<Record<(typeof counselingWeekdays)[number], string>>;
}[];
