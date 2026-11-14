// 요일별 상담 표(PRD 7-3, 와이어프레임 상담진 2안 CounselorE2*): 상담사 × 월~토.
// 값은 상담진 데이터(counselingDays·offersTesting)에서 만든다(Task 023-5, src/lib/content/counseling.ts).
// services 는 2안의 담당 줄("심리검사 · 심리상담")과 다른 선생님 카드 줄에 쓴다. 상담 시간·예약 방법은 확인 필요 35번.
export {
  counselingRowOf,
  counselingWeekdays,
  type CounselingRow,
  type CounselingWeekdayLabel,
} from "@/lib/content/counseling";
