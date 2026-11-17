import { CircleAlert } from "lucide-react"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

// 폼 항목 한 줄: 라벨 + 입력 + 도움말 + 오류. 오류는 아이콘 + 글자로만 알린다(PRD 6-5, 색만 쓰지 않는다).
// 입력 요소는 children 으로 받고, id 로 라벨·도움말·오류와 연결한다.
function FormField({
  id,
  label,
  required,
  hint,
  error,
  className,
  children,
}: {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-label font-medium text-foreground">
        {label}
        {required && (
          <span className="ml-1 text-brand-accent-text" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-caption text-muted-foreground">
          {hint}
        </p>
      )}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  )
}

// 오류 문구는 낱말(어절) 단위로 줄을 바꾼다(break-keep: "막힙니\n다."처럼 음절 중간에서 끊기지 않게).
// 띄어쓰기 없이 긴 값(주소 등)은 칸을 넘지 않도록 그때만 아무 데서나 끊는다(wrap-anywhere)
function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p
      id={id}
      className="flex items-start gap-2 text-label break-keep wrap-anywhere text-brand-accent-text"
    >
      <CircleAlert
        aria-hidden
        className="mt-0.5 size-4 shrink-0"
        strokeWidth={1.5}
      />
      {children}
    </p>
  )
}

export { FieldError, FormField }
