// 1차 상담 요일 표(PRD 7-3, 와이어프레임 상담진 2안). memberId 는 1차 코드 데이터 id(staff-members.ts)다.
// 2차 공개 화면은 이 값을 읽지 않고 DB 의 counselingDays·offersTesting 에서 만든다(src/lib/content/counseling.ts).
// 시드(scripts/seed-content.ts)가 상담 요일을 옮길 때와 그 결과를 맞춰 보는 테스트(counseling.test.ts)만 쓴다.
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
  memberId: number
  dayLabel: string
  services: readonly string[]
  days: Partial<Record<"월" | "화" | "수" | "목" | "금" | "토", string>>
}[]
