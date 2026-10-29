import { cva, type VariantProps } from "class-variance-authority"
import Link from "next/link"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

// 링크를 버튼 모양으로 그린다. 누르는 대상은 44px 이상(PRD 6-1).
// hover·press 는 제안서 B안의 main-hover 색(PRD 6-3)을 쓴다. secondary 는 바탕이 hover 표면(accent)과 같은 색이라 main-hover 로 바꿔야 변화가 보인다.
// kakao: 카카오톡 문의 버튼 전용 브랜드 예외(PRD 6-5). 다른 곳에 쓰지 않는다.
const linkButtonVariants = cva(
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-transparent px-4 text-label font-medium whitespace-nowrap transition-colors [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-main-hover active:bg-main-hover",
        outline:
          "border-input bg-card text-foreground hover:border-main-hover hover:bg-main-hover hover:text-primary-foreground active:border-main-hover active:bg-main-hover active:text-primary-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-main-hover hover:text-primary-foreground active:bg-main-hover active:text-primary-foreground",
        kakao:
          "bg-kakao text-kakao-foreground hover:brightness-95 active:brightness-95",
      },
    },
    defaultVariants: { variant: "default" },
  },
)

type Variant = VariantProps<typeof linkButtonVariants>

function LinkButton({
  variant,
  className,
  ...props
}: ComponentProps<typeof Link> & Variant) {
  return (
    <Link
      className={cn(linkButtonVariants({ variant }), className)}
      {...props}
    />
  )
}

// 외부·tel: 링크용. next/link 는 앱 안 이동에만 쓴다.
function AnchorButton({
  variant,
  className,
  ...props
}: ComponentProps<"a"> & Variant) {
  return (
    <a className={cn(linkButtonVariants({ variant }), className)} {...props} />
  )
}

export { AnchorButton, LinkButton, linkButtonVariants }
