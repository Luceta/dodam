import { StatusIndicator } from "@/components/site/status-indicator"
import { cn } from "@/lib/utils"
import type { Weekday, WeeklyScheduleStatus } from "@/lib/content/types"

// 원장님 요일별 진료 표의 한 칸(의료진 상세·오시는 길이 같이 쓴다). 색 점 + 글자라 색만으로 구분하지 않는다.
// 점 색은 임시 매핑이다: 진료 = open(main), 오전만 = break, 휴진 = closed. 상태 색 매핑 확정은 확인 필요 20번.
// 칸이 좁은 모바일(360px)에서는 점이 글자 위로 올라간다.
export const scheduleWeekdays: readonly { key: Weekday; label: string }[] = [
  { key: "mon", label: "월" },
  { key: "tue", label: "화" },
  { key: "wed", label: "수" },
  { key: "thu", label: "목" },
  { key: "fri", label: "금" },
  { key: "sat", label: "토" },
]

const statusView: Record<
  WeeklyScheduleStatus,
  { label: string; tone: "open" | "break" | "closed" }
> = {
  open: { label: "진료", tone: "open" },
  morningOnly: { label: "오전만", tone: "break" },
  closed: { label: "휴진", tone: "closed" },
}

function WeeklyScheduleCell({ status }: { status: WeeklyScheduleStatus }) {
  const { label, tone } = statusView[status]
  // 휴진은 빨강 없이(디자인 시스템) 스톤 면 + 굵은 글자로 먼저 보이게 한다. 진료 칸은 흰 면 그대로다.
  const isClosed = status === "closed"

  return (
    <td
      className={cn(
        "border border-border px-0.5 py-3",
        isClosed ? "bg-secondary" : "bg-card",
      )}
    >
      <StatusIndicator
        tone={tone}
        className={cn(
          "flex-col justify-center gap-1 text-caption whitespace-nowrap md:flex-row md:gap-2 md:text-label",
          isClosed && "font-semibold text-foreground",
        )}
      >
        {label}
      </StatusIndicator>
    </td>
  )
}

export { WeeklyScheduleCell }
