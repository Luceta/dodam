import { cn } from "@/lib/utils"

// 서버 데이터를 기다리는 동안 그 자리를 채우는 회색 줄(Suspense fallback).
// 화면이 비어 보이지 않게 하고, 다 불러오면 같은 자리에 내용이 들어온다. 움직임 줄이기 설정이면 깜박이지 않는다.
export function LoadingRows({
  rows = 3,
  label,
  className,
}: {
  rows?: number
  /** 화면 낭독기에 읽히는 이름(예: "초진 접수 목록") */
  label: string
  className?: string
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={`${label} 불러오는 중`}
      className={cn("flex flex-col gap-3", className)}
    >
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="h-11 animate-pulse rounded-lg bg-muted motion-reduce:animate-none"
        />
      ))}
    </div>
  )
}
