import { getKstMonthDay } from "@/lib/kst"
import { closures } from "@/lib/dummy/closures"

// 진료 일정 접힌 한 줄(F004). 팝업이 떠 있을 때는 없는 요소이고, 팝업 표시 여부는 Task 013 에서 가른다.
// 모양은 와이어프레임 HomeJFix: 흰 카드 한 줄 = [진료 일정] 태그 + 안내 글 + 밑줄 글자 "다시 보기".
// 360px 에서는 태그·"다시 보기"가 첫 줄, 안내 글이 둘째 줄(order 는 보이는 순서만 바꾸고 읽는 순서는 그대로).
// 줄 전체가 팝업을 다시 여는 버튼이다(동작은 Task 013, 지금은 모양만 있다).
export function ScheduleLine({
  actionLabel = "다시 보기",
}: {
  actionLabel?: string
}) {
  const shown = closures.filter((closure) => closure.showBanner)
  if (shown.length === 0) return null

  const { month } = getKstMonthDay(shown[0].startDate)
  const days = shown
    .map((closure) => {
      const { month: m, day } = getKstMonthDay(closure.startDate)
      return `${m}월 ${day}일 ${closure.homeLabel}`
    })
    .join(", ")

  return (
    <section
      aria-label="진료 일정"
      className="mx-auto w-full max-w-5xl px-4 md:px-6"
    >
      <button
        type="button"
        className="group flex min-h-11 w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-card px-4 py-2 text-left transition-colors hover:border-main-hover active:border-main-hover focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="rounded-sm bg-secondary px-2 text-caption font-medium text-secondary-foreground">
          진료 일정
        </span>
        <span className="order-3 min-w-0 basis-full text-body text-foreground sm:order-2 sm:basis-0 sm:flex-1">
          {month}월 진료 안내 · 휴진 {days}
        </span>
        <span className="order-2 ml-auto text-label text-primary underline underline-offset-4 group-hover:text-main-hover sm:order-3">
          {actionLabel}
        </span>
      </button>
    </section>
  )
}
