// 상담 요일(staff-members.counselingDays·offersTesting)로 공개 화면 문구·요일 표 값을 만든다(Task 023-5, 020-1 답).
// 1차 화면의 고정 값(counseling-schedule.ts 의 요일 표, staff-members.ts 의 schedule 문구)과 같은 결과가 나와야 한다.
// 순수 함수라 서버·클라이언트·테스트 어디서나 쓸 수 있다.
import type { StaffMember, Weekday } from "./types"

/** 상담 요일 표의 열. 상담은 월~토다(일요일 없음) */
export const counselingWeekdays = ["월", "화", "수", "목", "금", "토"] as const

export type CounselingWeekdayLabel = (typeof counselingWeekdays)[number]

const weekdayLabels: Record<Exclude<Weekday, "sun">, CounselingWeekdayLabel> = {
  mon: "월",
  tue: "화",
  wed: "수",
  thu: "목",
  fri: "금",
  sat: "토",
}

/**
 * 상담 요일을 한국어 요일 이름으로, 월~토 순서대로. 관리 화면에서 누른 순서와 상관없이 요일 순서다.
 * 일요일 등 상담 표에 없는 값은 버린다(Payload 선택지가 월~토라 들어오지 않는다)
 */
export function counselingDayLabels(
  days: readonly Weekday[],
): CounselingWeekdayLabel[] {
  return counselingWeekdays.filter((label) =>
    days.some((day) => day !== "sun" && weekdayLabels[day] === label),
  )
}

/**
 * 상담 요일 문구. 1차 staff-members.ts 의 schedule 과 같은 꼴이다.
 * 예: "월, 금요일 검사 및 상담", "화, 목요일 상담". 상담 요일이 없으면 undefined
 */
export function counselingSchedulePhrase(
  days: readonly Weekday[],
  offersTesting: boolean,
): string | undefined {
  const labels = counselingDayLabels(days)
  if (labels.length === 0) return undefined
  return `${labels.join(", ")}요일 ${offersTesting ? "검사 및 상담" : "상담"}`
}

/** 상담진 화면의 한 사람 값(1차 counselingMatrix 한 줄과 같은 모양) */
export type CounselingRow = {
  /** 다른 선생님 카드 줄. 예: "월·금요일" */
  dayLabel: string
  /** 담당 줄. 심리검사 담당이면 "심리검사"를 앞에 둔다 */
  services: readonly string[]
  /** 요일 표 칸. 상담하는 요일만 있다. 예: { 월: "검사·상담", 금: "검사·상담" } */
  days: Partial<Record<CounselingWeekdayLabel, string>>
}

/** 상담 요일이 없으면 undefined(1차에서 표에 없는 사람과 같다) */
export function counselingRowOf(
  member: Pick<StaffMember, "counselingDays" | "offersTesting">,
): CounselingRow | undefined {
  const labels = counselingDayLabels(member.counselingDays ?? [])
  if (labels.length === 0) return undefined
  const offersTesting = member.offersTesting === true
  const note = offersTesting ? "검사·상담" : "상담"
  return {
    dayLabel: `${labels.join("·")}요일`,
    services: offersTesting ? ["심리검사", "심리상담"] : ["심리상담"],
    days: Object.fromEntries(labels.map((label) => [label, note])),
  }
}
