import Image from "next/image"

import { PhotoPlaceholder } from "@/components/site/photo-placeholder"
import type { StaticImage } from "@/lib/content/types"
import { cn } from "@/lib/utils"

// 정적 사진을 정해진 비율 칸에 그린다. 칸의 비율은 className(aspect-*)으로 정한다.
// src 가 비어 있으면(사진 파일이 아직 없을 때) 자리 표시를 그린다.
// 기본은 칸을 채우고 넘치는 부분을 자른다(cover). fit="contain" 이면 사진 전체를 칸 안에 줄여 넣고
// 남는 자리는 칸 바탕(bg-muted)으로 둔다(직원이 올리는 내부시설 사진처럼 비율이 제각각일 때).
// 사람 사진은 얼굴이 위쪽에 있어 position="top" 으로 위를 기준으로 자른다.
function Photo({
  image,
  className,
  sizes = "(min-width: 1024px) 480px, 100vw",
  priority,
  position = "center",
  fit = "cover",
}: {
  image: StaticImage
  className?: string
  sizes?: string
  priority?: boolean
  position?: "center" | "top"
  fit?: "cover" | "contain"
}) {
  if (!image.src) {
    return <PhotoPlaceholder alt={image.alt} className={className} />
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border border-border bg-muted",
        className,
      )}
    >
      <Image
        src={image.src}
        alt={image.alt}
        fill
        sizes={sizes}
        // 첫 화면의 큰 사진: 미리 받고 우선순위를 높인다(Next 16 에서 priority 는 preload 로 바뀌었다, next 문서 image.md)
        preload={priority}
        fetchPriority={priority ? "high" : undefined}
        loading={priority ? "eager" : undefined}
        className={cn(
          fit === "contain" ? "object-contain" : "object-cover",
          position === "top" && "object-top",
        )}
      />
    </div>
  )
}

export { Photo }
