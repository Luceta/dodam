import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

// 상태 표시는 색 점 + 글자 한 묶음이다(디자인 시스템: 색만으로 구분하지 않는다. 빨강 금지).
// 점 색은 상태 토큰 별칭 3개(tokens.json status-open·break·closed) 안에서 고른다.
// 쓰는 곳: 초진 접수 상태, 원장님별 진료 요일 표, 관리자 중복 의심. tone 은 호출하는 쪽에서 고른다.
const dotVariants = cva("shrink-0 rounded-full", {
  variants: {
    tone: {
      open: "size-2.5 bg-primary", // status-open = main
      break: "size-2.5 bg-brand-accent", // status-break = brand-accent
      closed: "size-2.5 bg-brand-accent-text", // status-closed = dark rust
      // 반만 하는 날(예: 오전만): 녹슨 주황 테두리 + 왼쪽 절반만 연한 호박색. 모양으로도 "반"이 보여
      // 색을 구분하기 어려워도 휴진(꽉 찬 점)과 다르게 읽힌다. 테두리 대비: 라이트 4.96 / 다크 5.10.
      // 다크에서는 연한 호박색이 어두워지므로 채움도 테두리 색으로 한다
      partial:
        "size-2.5 border border-brand-accent-text bg-[linear-gradient(90deg,var(--brand-accent-soft)_50%,transparent_50%)] dark:bg-[linear-gradient(90deg,var(--brand-accent-text)_50%,transparent_50%)]",
      // 반만 하는 날의 오후 쪽(예: 오후만): partial 과 같은 색으로 오른쪽 절반만 채운다
      partialLate:
        "size-2.5 border border-brand-accent-text bg-[linear-gradient(90deg,transparent_50%,var(--brand-accent-soft)_50%)] dark:bg-[linear-gradient(90deg,transparent_50%,var(--brand-accent-text)_50%)]",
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
