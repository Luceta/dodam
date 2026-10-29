import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

// 떠 있는 카드형 팝업·안내창의 모양. 배경을 어둡게·흐리게 하지 않는다(PRD 6-5). 그림자 대신 line-control 테두리.
// 열고 닫는 안내창은 site/dialog.tsx 가 같은 모양(floatingCardClass)을 쓴다. 이 컴포넌트는 열린 상태를 정적으로 그릴 때 쓴다.
export const floatingCardClass =
  "max-w-sm rounded-lg border border-input bg-card p-6 text-card-foreground"

function FloatingCard({
  title,
  titleId,
  className,
  children,
  actions,
}: {
  title: string
  titleId: string
  className?: string
  children?: ReactNode
  actions?: ReactNode
}) {
  return (
    <section
      role="dialog"
      aria-labelledby={titleId}
      className={cn("w-full", floatingCardClass, className)}
    >
      <h2 id={titleId} className="font-heading text-heading text-foreground">
        {title}
      </h2>
      {children && <div className="mt-3 text-muted-foreground">{children}</div>}
      {actions && <div className="mt-6 flex flex-wrap gap-2">{actions}</div>}
    </section>
  )
}

export { FloatingCard }
