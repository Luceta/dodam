import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

// 흰 카드는 반드시 line 테두리와 함께 쓴다(바탕과 대비 1.10이라 테두리가 없으면 보이지 않는다). 그림자는 쓰지 않는다.
function SiteCard({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-card p-5 text-card-foreground md:p-6",
        className,
      )}
      {...props}
    />
  )
}

export { SiteCard }
