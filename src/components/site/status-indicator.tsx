import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

// 상태 표시는 색 점 + 글자 한 묶음이다(디자인 시스템: 색만으로 구분하지 않는다. 빨강 금지).
// 점 색은 상태 토큰 별칭 3개(tokens.json status-open·break·closed) 안에서 고른다.
// 진료 상태 4종·접수 상태와 이 tone 의 매핑은 확인 필요 20번이라 여기서 확정하지 않는다(임시 매핑).
const dotVariants = cva("shrink-0 rounded-full", {
  variants: {
    tone: {
      open: "size-2.5 bg-primary", // status-open = main
      break: "size-2.5 bg-brand-accent", // status-break = brand-accent
      closed: "size-2.5 bg-brand-accent-text", // status-closed = dark rust
    },
  },
})

function StatusIndicator({
  tone,
  className,
  children,
  ...props
}: ComponentProps<"span"> &
  Required<Pick<VariantProps<typeof dotVariants>, "tone">>) {
  return (
    <span
      className={cn("inline-flex items-center gap-2 text-label", className)}
      {...props}
    >
      <span aria-hidden className={dotVariants({ tone })} />
      {children}
    </span>
  )
}

export { StatusIndicator }
