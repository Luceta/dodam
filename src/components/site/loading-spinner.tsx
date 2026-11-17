import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

// 화면 내용을 기다리는 동안 보이는 로딩 표시(shadcn Spinner). 느린 망 대비용이라 0.4초 넘게 기다릴 때만 서서히 나타난다.
// 빠른 망에서는 그 전에 내용이 와서 로딩 표시가 보이지 않는다. 매번 번쩍이면 오히려 느려 보인다(사용자 결정 2026-11-14).
// 움직임 줄이기 설정이면 돌지 않는다(globals.css). 화면 낭독기에는 "○○ 불러오는 중"으로 읽힌다.
function LoadingSpinner({
  label,
  className,
}: {
  /** 화면 낭독기에 읽히는 이름(예: "초진 접수") */
  label: string
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label={`${label} 불러오는 중`}
      className={cn(
        "flex justify-center animate-in fade-in fill-mode-both delay-400 duration-200",
        className,
      )}
    >
      <Spinner
        role={undefined}
        aria-label={undefined}
        aria-hidden
        className="size-8 text-primary"
      />
    </div>
  )
}

// 버튼 안의 작은 로딩 표시. 누른 뒤 서버를 기다리는 동안 버튼 글자 앞에 바로 보인다(늦게 나타나지 않는다).
// 글을 올리는 것처럼 사람이 직접 누른 동작은 반응이 바로 보여야 다시 누르거나 떠나지 않는다(사용자 지적 2026-11-14).
// 읽어 주는 글은 버튼 글자(예: "올리는 중…")가 맡으므로 아이콘은 화면 낭독기에서 숨긴다.
function ButtonSpinner({ className }: { className?: string }) {
  return (
    <Spinner
      role={undefined}
      aria-label={undefined}
      aria-hidden
      className={cn("size-5", className)}
    />
  )
}

export { ButtonSpinner, LoadingSpinner }
