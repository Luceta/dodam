import { StatusIndicator } from "@/components/site/status-indicator"
import { cn } from "@/lib/utils"
import type { Weekday, WeeklyScheduleStatus } from "@/lib/content/types"

// 원장님 요일별 진료 표의 한 칸(의료진 상세·오시는 길이 같이 쓴다). 색 점 + 글자라 색만으로 구분하지 않는다.
// 점: 진료 = open(main, 꽉 찬 초록), 오전만 = partial(반만 찬 호박색 점), 휴진 = closed(꽉 찬 녹슨 주황).
// 오전만은 휴진과 색이 비슷해 구분이 어려워 모양(반만 찬 점)과 색(연한 호박색)을 바꿨다 [사용자 요청 2026-11-05].
// 오후만(사용자 요청 2026-12-15)은 같은 색으로 오른쪽 절반만 찬 점이다(오전 = 왼쪽, 오후 = 오른쪽).
// 상태 색 매핑 확정은 확인 필요 20번.
// 칸이 좁은 모바일(360px)에서는 점이 글자 위로 올라가고 글자도 작게 둔다(칸 폭 약 39px). 768px 부터는 진료시간 표와 같은 16px.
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
  { label: string; tone: "open" | "partial" | "partialLate" | "closed" }
> = {
  open: { label: "진료", tone: "open" },
  morningOnly: { label: "오전만", tone: "partial" },
  afternoonOnly: { label: "오후만", tone: "partialLate" },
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
          "flex-col justify-center gap-1 text-caption whitespace-nowrap md:flex-row md:gap-2 md:text-body",
          isClosed && "font-semibold text-foreground",
        )}
      >
        {label}
      </StatusIndicator>
    </td>
  )
}

export { WeeklyScheduleCell }
