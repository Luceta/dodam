import { connection } from "next/server"

import { SchedulePopup } from "@/components/site/schedule-popup-lazy"
import { getKstMonthDay } from "@/lib/kst"
import { activePopup, intakeLine, scheduleLines } from "@/lib/content/schedule"
import {
  getClosures,
  getDoctors,
  getIntakeCopy,
  getPopups,
} from "@/lib/content/queries"
import { readOrHide } from "@/lib/content/read-or-hide"
import { upcomingOpenAt } from "@/lib/intake/next-open"
import { getIntakeIsOpen } from "@/lib/intake/settings"

// 진료 일정 팝업 자리(PRD F004). 노출 기간과 접수 마감 여부를 요청 시점에 판단하므로
// 부르는 쪽이 <Suspense> 로 감싼다. 노출 중인 팝업이 없거나 DB 를 못 읽으면 아무것도 그리지 않는다.
export async function ScheduleSection({ mode }: { mode: "home" | "line" }) {
  await connection()
  const now = new Date()
  const data = await readOrHide("진료 일정 팝업 읽기", () =>
    Promise.all([
      getPopups(),
      getClosures(),
      getDoctors(),
      getIntakeCopy(),
      getIntakeIsOpen(),
    ]),
  )
  if (!data) return null
  const [popups, closures, doctors, intakeCopy, isOpen] = data
  const popup = activePopup(popups, now)
  if (!popup) return null

  const { closureLines, doctorLines } = scheduleLines(closures, doctors, now)
  // 접힌 줄: "{제목} · 휴진 11월 3일, 11월 4일" (휴진이 없으면 제목만)
  const days = closures
    .filter(
      (closure) =>
        closure.showBanner &&
        closure.kind !== "doctor" &&
        closureLines.some((line) => line.includes(closure.homeLabel)),
    )
    .map((closure) => {
      const { month, day } = getKstMonthDay(closure.startDate)
      return `${month}월 ${day}일`
    })

  return (
    <SchedulePopup
      mode={mode}
      popupId={popup.id}
      contentVersion={popup.contentVersion}
      title={popup.title}
      body={popup.body}
      closureLines={closureLines}
      doctorLines={doctorLines}
      intakeLine={intakeLine(
        isOpen,
        upcomingOpenAt(intakeCopy.nextOpenAt, now.getTime()),
      )}
      allowHideToday={popup.allowHideToday}
      allowHideForever={popup.allowHideForever}
      summary={
        days.length > 0
          ? `${popup.title} · 휴진 ${days.join(", ")}`
          : popup.title
      }
    />
  )
}
