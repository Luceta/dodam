// 진료 일정 팝업의 내용(PRD F004). 순수 함수이고 현재 시각은 부르는 쪽이 요청 시점에 넘긴다.
// 글자로만 쓴다. 월간 달력·진료실×요일 표는 넣지 않는다.
import { formatKstDateTime, getKstMonthDay, toKstDate } from "../kst"
import type { Closure, IsoDateTime, Popup, StaffMember } from "./types"

/** 노출 기간 안(시작 포함·끝 미포함)의 켜진 팝업 중 우선순위 1위 하나 */
export function activePopup(
  popups: readonly Popup[],
  now: Date,
): Popup | undefined {
  const time = now.getTime()
  return [...popups]
    .filter(
      (popup) =>
        popup.isActive &&
        new Date(popup.startsAt).getTime() <= time &&
        time < new Date(popup.endsAt).getTime(),
    )
    .sort((a, b) => a.priority - b.priority)[0]
}

const kindLabel: Record<Closure["kind"], string> = {
  full: "휴진",
  doctor: "원장 휴진",
  shortened: "단축 진료",
}

const weekday = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  weekday: "short",
})

function dayLabel(instant: Closure["startDate"]) {
  const { month, day } = getKstMonthDay(instant)
  return `${month}월 ${day}일(${weekday.format(new Date(instant))})`
}

/** 이번 달(한국 날짜) 안에 걸친 휴진을 "날짜 · 사유 · 종류" 한 줄씩. 원장 휴진은 따로 모은다 */
export function scheduleLines(
  closures: readonly Closure[],
  doctors: readonly StaffMember[],
  now: Date,
): { closureLines: string[]; doctorLines: string[] } {
  const month = toKstDate(now).slice(0, 7)
  const inMonth = closures
    .filter(
      (closure) =>
        closure.includeInSchedule &&
        toKstDate(closure.startDate).slice(0, 7) <= month &&
        month <= toKstDate(closure.endDate).slice(0, 7),
    )
    .toSorted((a, b) => a.startDate.localeCompare(b.startDate))

  const range = (closure: Closure) =>
    closure.startDate === closure.endDate
      ? dayLabel(closure.startDate)
      : `${dayLabel(closure.startDate)}~${dayLabel(closure.endDate)}`
  const doctorName = (id?: number) => doctors.find((member) => member.id === id)

  return {
    closureLines: inMonth
      .filter((closure) => closure.kind !== "doctor")
      .map((closure) => {
        const hours =
          closure.kind === "shortened" && closure.shortHours
            ? ` ${closure.shortHours.start}~${closure.shortHours.end}`
            : ""
        return `${range(closure)} · ${closure.homeLabel} · ${kindLabel[closure.kind]}${hours}`
      }),
    doctorLines: inMonth
      .filter((closure) => closure.kind === "doctor")
      .map((closure) => {
        const doctor = doctorName(closure.doctor)
        const who = doctor
          ? `${doctor.roomNumber}진료실 ${doctor.name} 원장`
          : closure.homeLabel
        return `${range(closure)} · ${who} 휴진`
      }),
  }
}

/**
 * 초진 접수 한 줄. 마감일 때만 "지금은 접수 마감 · 다음 초진 접수 · {일시}부터"다.
 * 다음 접수 일시가 없거나 지났으면(부르는 쪽이 next-open.ts 로 거른 값이 null) "지금은 접수 마감"만 둔다.
 * 열림 상태는 상태 상자처럼 줄을 두지 않는다(초진 접수 상태 상자와 같은 결정, 사용자 결정 2026-11-03).
 */
export function intakeLine(
  isOpen: boolean,
  nextOpenAt: IsoDateTime | null,
): string | undefined {
  if (isOpen) return undefined
  return nextOpenAt
    ? `지금은 접수 마감 · 다음 초진 접수 · ${formatKstDateTime(nextOpenAt)}부터`
    : "지금은 접수 마감"
}
