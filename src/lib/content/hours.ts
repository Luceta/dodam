// 진료시간(ClinicHours)으로 화면 문구를 만든다. 저장하지 않고 그릴 때만 만든다.
// 문구 모양은 PRD 7-6 원문("오전 10:00 - 오후 07:00")을 따른다.
// 진료시간은 원장·관리자가 관리 화면(/admin/hours)에서 요일마다 고친다(사용자 요청 2026-12-15).
// 그래서 요일을 하나씩 보지 않고, 시간이 같은 이어진 요일끼리 묶어 "월~금"·"토요일"처럼 적는다.
// 지금 진료시간(월~금 같음, 토 단축, 일 휴진)으로는 예전 고정 문구와 글자가 같다(hours.test.ts).
import type { ClinicHours, ClinicHoursDay, KstTime, Weekday } from "./types"

/** "13:00" → "오후 01:00" */
export function formatTimeLabel(time: KstTime): string {
  const [hour, minute] = time.split(":").map(Number)
  const period = hour < 12 ? "오전" : "오후"
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return `${period} ${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
}

const weekdayOrder: readonly Weekday[] = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
]
const shortNames: Record<Weekday, string> = {
  mon: "월",
  tue: "화",
  wed: "수",
  thu: "목",
  fri: "금",
  sat: "토",
  sun: "일",
}
const isWeekend = (day: Weekday) => day === "sat" || day === "sun"

type OpenDay = ClinicHoursDay & { start: KstTime; end: KstTime }
type DayGroup = { days: Weekday[]; first: OpenDay }

/** 요일 순서대로 진료하는 날만. 시각이 빠진 날은 휴진으로 본다 */
function openDays(hours: ClinicHours): OpenDay[] {
  return weekdayOrder.flatMap((day) => {
    const row = hours.weekly.find((item) => item.day === day)
    return row && !row.isClosed && row.start && row.end
      ? [{ ...row, start: row.start, end: row.end }]
      : []
  })
}

/** 바로 앞 요일과 이어지고 key 가 같으면 한 묶음으로 둔다 */
function groupBy(days: readonly OpenDay[], key: (day: OpenDay) => string) {
  const groups: DayGroup[] = []
  for (const day of days) {
    const last = groups.at(-1)
    const previous = last?.days.at(-1)
    const adjacent =
      previous != null &&
      weekdayOrder.indexOf(day.day) === weekdayOrder.indexOf(previous) + 1
    if (last && adjacent && key(last.first) === key(day))
      last.days.push(day.day)
    else groups.push({ days: [day.day], first: day })
  }
  return groups
}

const rangeKey = (day: OpenDay) => `${day.start}-${day.end}`
const lunchKey = (day: OpenDay) => `${day.lunchStart}-${day.lunchEnd}`
const hasLunch = (day: ClinicHoursDay) =>
  Boolean(day.lunchStart && day.lunchEnd)

/** 하루면 "토요일"(short 면 "토"), 여러 날이면 "월~금" */
function daysLabel(days: readonly Weekday[], short = false): string {
  if (days.length === 1)
    return short ? shortNames[days[0]] : `${shortNames[days[0]]}요일`
  return `${shortNames[days[0]]}~${shortNames[days.at(-1)!]}`
}

const rangeLabel = (start: KstTime, end: KstTime) =>
  `${formatTimeLabel(start)} - ${formatTimeLabel(end)}`

const groupLine = ({ days, first }: DayGroup) =>
  `${daysLabel(days, true)} ${rangeLabel(first.start, first.end)}`

/**
 * 모바일 메뉴의 평일 한 줄. 월~금이 같으면 "평일 오전 10:00 - 오후 07:00",
 * 다르면 "월~목 오전 10:00 - 오후 07:00 · 금 오전 10:00 - 오후 05:00"
 */
export function weekdayHoursLine(hours: ClinicHours): string {
  const groups = groupBy(
    openDays(hours).filter((day) => !isWeekend(day.day)),
    rangeKey,
  )
  const [only] = groups
  if (groups.length === 1 && only.days.length === 5)
    return `평일 ${rangeLabel(only.first.start, only.first.end)}`
  return groups.map(groupLine).join(" · ")
}

/** 홈 문의 영역·의료진 상세·설명 문구의 한 줄: "월~금 오전 10:00 - 오후 07:00 · 토 오전 09:00 - 오후 01:00" */
export function hoursSummaryLine(hours: ClinicHours): string {
  return groupBy(openDays(hours), rangeKey).map(groupLine).join(" · ")
}

/** 오시는 길 진료시간표. 시간 묶음마다 한 줄 → 점심시간 → 휴진 */
export function hoursTable(
  hours: ClinicHours,
): readonly { label: string; value: string }[] {
  const days = openDays(hours)
  const someLunch = days.some(hasLunch)
  const timeRows = groupBy(days, rangeKey).map(({ days: group, first }) => {
    // 다른 요일에는 점심시간이 있는데 이 묶음에는 없으면 적어 준다(예: 토요일)
    const noLunch =
      someLunch &&
      group.every((day) => !hasLunch(days.find((item) => item.day === day)!))
    return {
      label: daysLabel(group),
      value: `${rangeLabel(first.start, first.end)}${noLunch ? " (점심시간 없음)" : ""}`,
    }
  })

  const lunchGroups = groupBy(days.filter(hasLunch), lunchKey)
  const sameLunch = new Set(lunchGroups.map(({ first }) => lunchKey(first)))
  const lunchRows = lunchGroups.map(({ days: group, first }) => ({
    label: sameLunch.size === 1 ? "점심시간" : `점심시간 (${daysLabel(group)})`,
    value: rangeLabel(first.lunchStart!, first.lunchEnd!),
  }))
  // 점심시간이 모든 묶음에서 같으면(사이에 휴진·점심 없는 날이 끼어도) 한 줄로 둔다
  const lunch = sameLunch.size === 1 ? lunchRows.slice(0, 1) : lunchRows

  const closed = weekdayOrder
    .filter((day) => !days.some((item) => item.day === day))
    .map((day) => `${shortNames[day]}요일`)
  return [
    ...timeRows,
    ...lunch,
    // 공휴일은 요일 표에 없는 원문 문구다(PRD 7-6). 공휴일 휴진 입력은 확인 필요 23번
    { label: "휴진", value: [...closed, "공휴일"].join(", ") },
  ]
}
