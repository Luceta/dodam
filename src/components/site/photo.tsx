import { PhotoImage } from "@/components/site/photo-image"
import { PhotoPlaceholder } from "@/components/site/photo-placeholder"
import { PHOTO_SIZES } from "@/lib/content/photo-sizes"
import type { StaticImage } from "@/lib/content/types"
import { cn } from "@/lib/utils"

// 정적 사진을 정해진 비율 칸에 그린다. 칸의 비율은 className(aspect-*)으로 정한다.
// src 가 비어 있으면(사진 파일이 아직 없을 때) 자리 표시를 그린다.
// 기본은 칸을 채우고 넘치는 부분을 자른다(cover). fit="contain" 이면 사진 전체를 칸 안에 줄여 넣고
// 남는 자리는 칸 바탕(bg-muted)으로 둔다(직원이 올리는 내부시설 사진처럼 비율이 제각각일 때).
// 사람 사진은 얼굴이 위쪽에 있어 position="top" 으로 위를 기준으로 자른다.
// priority 는 첫 화면에 보이는 사진에만 준다. 받는 순서와 나타나는 방식은 photo-image.tsx 가 맡는다.
function Photo({
  image,
  className,
  sizes = PHOTO_SIZES.standard,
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
      <PhotoImage
        src={image.src}
        alt={image.alt}
        sizes={sizes}
        priority={priority}
        className={cn(
          fit === "contain" ? "object-contain" : "object-cover",
          position === "top" && "object-top",
        )}
      />
    </div>
  )
}

export { Photo }
