import type { ComponentProps } from "react"

import { Checkbox as UiCheckbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"

// 체크박스 보정: 상자는 20px, 누르는 영역(after)은 사방 12px 넓혀 44px(PRD 6-1).
// 테두리는 border-input(line-control). 포커스는 shadcn 의 반투명 ring-ring/50 대신 불투명 ring-ring 2px.
function Checkbox({ className, ...props }: ComponentProps<typeof UiCheckbox>) {
  return (
    <UiCheckbox
      className={cn(
        "size-5 rounded-sm after:-inset-3 focus-visible:ring-2 focus-visible:ring-ring dark:bg-card",
        className,
      )}
      {...props}
    />
  )
}

export { Checkbox }
