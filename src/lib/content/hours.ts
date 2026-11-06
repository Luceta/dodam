// 진료시간(ClinicHours)으로 화면 문구를 만든다. 저장하지 않고 그릴 때만 만든다.
// 문구 모양은 PRD 7-6 원문("오전 10:00 - 오후 07:00")을 따른다.
import type { ClinicHours, ClinicHoursDay, KstTime } from "./types"

/** "13:00" → "오후 01:00" */
export function formatTimeLabel(time: KstTime): string {
  const [hour, minute] = time.split(":").map(Number)
  const period = hour < 12 ? "오전" : "오후"
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return `${period} ${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
}

function rangeLabel(day: ClinicHoursDay | undefined): string {
  if (!day || day.isClosed || !day.start || !day.end) return ""
  return `${formatTimeLabel(day.start)} - ${formatTimeLabel(day.end)}`
}

const dayOf = (hours: ClinicHours, day: ClinicHoursDay["day"]) =>
  hours.weekly.find((item) => item.day === day)

/** 모바일 메뉴의 평일 한 줄: "평일 오전 10:00 - 오후 07:00" */
export function weekdayHoursLine(hours: ClinicHours): string {
  return `평일 ${rangeLabel(dayOf(hours, "mon"))}`
}

/** 홈 문의 영역·의료진 상세의 한 줄: "월~금 오전 10:00 - 오후 07:00 · 토 오전 09:00 - 오후 01:00" */
export function hoursSummaryLine(hours: ClinicHours): string {
  return `월~금 ${rangeLabel(dayOf(hours, "mon"))} · 토 ${rangeLabel(dayOf(hours, "sat"))}`
}

/** 오시는 길 진료시간표 4줄 */
export function hoursTable(
  hours: ClinicHours,
): readonly { label: string; value: string }[] {
  const weekday = dayOf(hours, "mon")
  const saturday = dayOf(hours, "sat")
  const lunch =
    weekday?.lunchStart && weekday.lunchEnd
      ? `${formatTimeLabel(weekday.lunchStart)} - ${formatTimeLabel(weekday.lunchEnd)}`
      : ""
  return [
    { label: "월~금", value: rangeLabel(weekday) },
    {
      label: "토요일",
      value: `${rangeLabel(saturday)}${saturday && !saturday.lunchStart ? " (점심시간 없음)" : ""}`,
    },
    { label: "점심시간", value: lunch },
    // 공휴일은 요일 표에 없는 원문 문구다(PRD 7-6). 공휴일 휴진 입력은 확인 필요 23번
    { label: "휴진", value: "일요일, 공휴일" },
  ]
}
