// 진료 상태 계산(F002). 판단 기준은 한국 표준시, 시간 구간은 시작 포함·종료 미포함(PRD 13-4).
// 순수 함수다. 현재 시각(now)은 부르는 쪽이 요청 시점에(Suspense 안, connection() 뒤) 만들어 넘긴다.
// 공휴일은 휴진(closures)에 넣어야 휴진으로 보인다. 넣는 시점은 확인 필요 23번.
import type { ClinicHoursDay, KstTime, Weekday } from "../content/types"
import { toKstDate } from "../kst"
import {
  clinicStatusLabels,
  type ClinicStatus,
  type ClinicStatusKind,
  type GetClinicStatus,
} from "./types"

const kstClockParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Seoul",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

const weekdayByShortName: Record<string, Weekday> = {
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
  Sun: "sun",
}

/** 한국 시각의 요일과 자정부터 지난 분 */
function kstClock(now: Date): { day: Weekday; minutes: number } {
  const parts = Object.fromEntries(
    kstClockParts.formatToParts(now).map((part) => [part.type, part.value]),
  )
  return {
    day: weekdayByShortName[parts.weekday],
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  }
}

/** "13:30" → 810 */
function toMinutes(time: KstTime): number {
  const [hour, minute] = time.split(":").map(Number)
  return hour * 60 + minute
}

/** start 이상 end 미만 */
function within(minutes: number, start: KstTime, end: KstTime): boolean {
  return toMinutes(start) <= minutes && minutes < toMinutes(end)
}

function status(
  kind: ClinicStatusKind,
  closureId?: ClinicStatus["closureId"],
): ClinicStatus {
  return { kind, label: clinicStatusLabels[kind], closureId }
}

export const getClinicStatus: GetClinicStatus = (now, hours, closures) => {
  const today = toKstDate(now)
  const { day, minutes } = kstClock(now)

  // 오늘(한국 날짜)이 기간 안에 드는 휴진. 원장 휴진(kind "doctor")은 병원 전체 상태를 바꾸지 않는다
  const todayClosures = closures.filter(
    (closure) =>
      toKstDate(closure.startDate) <= today &&
      today <= toKstDate(closure.endDate),
  )
  const fullClosure = todayClosures.find((closure) => closure.kind === "full")
  if (fullClosure) return status("closedDay", fullClosure.id)

  const regular: ClinicHoursDay | undefined = hours.weekly.find(
    (item) => item.day === day,
  )
  if (!regular || regular.isClosed || !regular.start || !regular.end) {
    return status("closedDay")
  }

  // 단축 진료는 그날의 진료 시작·종료만 바꾼다. 점심시간은 요일 표를 따른다
  const shortened = todayClosures.find(
    (closure) => closure.kind === "shortened" && closure.shortHours,
  )
  const start = shortened?.shortHours?.start ?? regular.start
  const end = shortened?.shortHours?.end ?? regular.end

  if (!within(minutes, start, end)) {
    return status("closedHours", shortened?.id)
  }
  if (
    regular.lunchStart &&
    regular.lunchEnd &&
    within(minutes, regular.lunchStart, regular.lunchEnd)
  ) {
    return status("lunch", shortened?.id)
  }
  return status("open", shortened?.id)
}
