import type { ComponentProps } from "react"

import { Button as UiButton } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// 사이트에서 쓰는 버튼. components/ui/button.tsx 는 shadcn add 가 덮어쓰므로
// 디자인 시스템 보정은 여기서 한다.
// - default hover·press: bg-primary/80(글자 대비 3.47, AA 미달) → main-hover(라이트 7.33 · 다크 7.36). 휴대폰은 press 에 같은 색(PRD 6-3)
// - 포커스: shadcn 은 outline-none + ring-ring/50(반투명, 대비 부족) → 불투명 ring-ring
// - 글자 크기: shadcn 원본의 병합기가 text-label 을 글자 색으로 오인해 text-primary-foreground 를 지운다(버튼 글자가 짙은 색이 되어 대비 3.01).
//   important(text-label!)로 두면 서로 충돌하지 않는다(src/lib/utils.ts 주석)
// - 누르는 대상은 44px 이상(PRD 6-1): shadcn 기본 h-8 을 min-h-11 로 끌어올린다
// - link: 평상시에도 밑줄. 링크 색 main 과 본문 ink 의 대비가 3.01 이라 색만으로는 구분되지 않는다(WCAG 1.4.1)
const variantFixes = {
  default: "hover:bg-main-hover active:bg-main-hover",
  // outline: 평소에도 흰 바탕(bg-card). shadcn 원본은 bg-background(페이지 바탕)라 베이지 위에서 묻혔다(2026-11-12 사용자 확인).
  // hover·press 는 주 버튼과 겹치지 않게 러스트 테두리·글자(link-button 과 같다)
  outline:
    "bg-card hover:border-brand-accent-text hover:bg-card hover:text-brand-accent-text active:border-brand-accent-text active:bg-card active:text-brand-accent-text",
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
    <UiButton
      variant={variant}
      className={cn(
        "min-h-11 px-4 text-label! focus-visible:ring-2 focus-visible:ring-ring",
        fix,
        className,
      )}
      {...props}
    />
  )
}

export { Button }
