import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

import { rawButtonDisabled } from "./content-save"

// 관리자 화면의 공통 × 지우기 버튼(의료진·상담진 카드, 역서 표지, 내부시설 사진).
// 누르는 영역은 늘 44px(PRD 6-1)이고, 보이는 동그라미만 크기를 고른다.
// - md(28px): 사람 카드처럼 넓은 줄의 오른쪽 위
// - sm(20px): 표지·사진 같은 작은 타일 위. 그림을 덜 가린다(사용자 요청 2026-12-22)
// 확인 창·포커스 이동 같은 동작은 부르는 쪽이 onClick·ref 로 붙인다
const markSize = {
  sm: "size-5 text-label",
  md: "size-7 text-body",
} as const

function RemoveButton({
  size = "md",
  className,
  ...props
}: Omit<ComponentProps<"button">, "children" | "type"> & {
  size?: keyof typeof markSize
}) {
  return (
    <button
      type="button"
      className={cn(
        "group flex size-11 items-center justify-center rounded-full",
        rawButtonDisabled,
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          "flex items-center justify-center rounded-full border border-input bg-card leading-none text-foreground transition-colors group-hover:border-brand-accent-text group-hover:text-brand-accent-text group-active:border-brand-accent-text group-active:text-brand-accent-text",
          markSize[size],
        )}
      >
        ×
      </span>
    </button>
  )
}

export { RemoveButton }
