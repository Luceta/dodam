import type { ComponentProps } from "react"

import { Button as UiButton } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// 사이트에서 쓰는 버튼. components/ui/button.tsx 는 shadcn add 가 덮어쓰므로
// 디자인 시스템 보정은 여기서 한다.
// - default hover: bg-primary/80(글자 대비 3.47, AA 미달) → main-hover(7.10)
// - link: 평상시에도 밑줄. 링크 색 main 과 본문 ink 의 대비가 2.73 이라 색만으로는 구분되지 않는다(WCAG 1.4.1)
const variantFixes = {
  default: "hover:bg-main-hover",
  link: "underline underline-offset-4",
} as const

function Button({
  className,
  variant = "default",
  ...props
}: ComponentProps<typeof UiButton>) {
  const fix =
    variant && variant in variantFixes
      ? variantFixes[variant as keyof typeof variantFixes]
      : undefined

  return (
    <UiButton variant={variant} className={cn(fix, className)} {...props} />
  )
}

export { Button }
