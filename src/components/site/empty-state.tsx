import { Inbox } from "lucide-react"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

// 빈 상태: 목록이 0건일 때 안내 문구. 예) 초진 접수 "아직 접수된 글이 없습니다".
function EmptyState({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg border border-border bg-card px-4 py-10 text-center text-muted-foreground",
        className,
      )}
    >
      <Inbox aria-hidden className="size-6" strokeWidth={1.5} />
      <p>{children}</p>
    </div>
  )
}

export { EmptyState }
