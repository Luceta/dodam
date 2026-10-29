import type { ComponentProps } from "react"

import { Input as UiInput } from "@/components/ui/input"
import { Textarea as UiTextarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

// 입력칸 보정. components/ui 는 shadcn add 가 덮어쓰므로 여기서 고친다.
// - 높이: shadcn h-8(32px) → 44px 이상(PRD 6-1)
// - 테두리: border-input = line-control(바탕 대비 3.31). 다크에서도 bg-card 로 둔다(input/30 반투명 금지)
// - 포커스: shadcn 은 outline-none + ring-ring/50(반투명, 대비 부족)이라 불투명 ring-ring 2px 로 바꾼다
// - 글자: 본문 16px 하한. shadcn 의 md:text-sm 이 원본 안에서 병합되지 않아 important 로 고정한다(src/lib/utils.ts 주석)
const fieldFix =
  "rounded-md bg-card px-3 text-body! md:text-body! focus-visible:ring-2 focus-visible:ring-ring dark:bg-card"

function Input({ className, ...props }: ComponentProps<typeof UiInput>) {
  return (
    <UiInput
      className={cn("h-auto min-h-11 py-2", fieldFix, className)}
      {...props}
    />
  )
}

function Textarea({ className, ...props }: ComponentProps<typeof UiTextarea>) {
  return (
    <UiTextarea
      className={cn("min-h-28 py-2", fieldFix, className)}
      {...props}
    />
  )
}

export { Input, Textarea }
