import { iconStroke, type ContactLink } from "@/components/site/contact-links"
import { cn } from "@/lib/utils"

// 바로 연결 항목의 아이콘. 선 아이콘은 그대로, 브랜드 아이콘(카카오톡·네이버 블로그·인스타그램)은
// 브랜드 색 타일 또는 컬러 아이콘이다(사용자 결정 2026-11-02). 흰 바탕에서 카카오 노랑 글리프가 보이지 않아서다.
// mono 는 참고 사이트(밝은봄) 방식 비교안이다. 채운 단색 아이콘이라 색은 바깥(currentColor)에서 정한다.
// className 은 아이콘(또는 타일)의 바깥 크기다. 타일 안 로고는 크기의 60%다.
function ContactIcon({
  link,
  className,
  mono = false,
  bar = false,
}: {
  link: Pick<ContactLink, "icon" | "brand" | "tile" | "monoIcon" | "barIcon">
  className?: string
  mono?: boolean
  bar?: boolean
}) {
  if (mono) {
    const MonoIcon = link.monoIcon ?? link.icon
    return <MonoIcon aria-hidden className={className} />
  }
  // bar 는 오른쪽 고정 바다. 채운 아이콘이 있으면 그것을 쓴다(strokeWidth 를 넘기지 않는다)
  if (bar && link.barIcon) {
    const BarIcon = link.barIcon
    return <BarIcon aria-hidden className={className} />
  }
  const Icon = link.icon
  if (!link.tile) {
    return <Icon aria-hidden className={className} {...iconStroke(link)} />
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-[28%]",
        link.tile,
        className,
      )}
    >
      <Icon className="size-[60%]" />
    </span>
  )
}

export { ContactIcon }
