import { ImageIcon } from "lucide-react"

import { cn } from "@/lib/utils"

// 사진 파일이 없는 동안 쓰는 자리. 사진 톤은 석회암이라 surface-tint 면 + line 테두리로 그린다.
// 실제 사진이 들어오면 next/image 로 바꾸고 alt 는 데이터의 StaticImage.alt 를 쓴다(Task 010).
function PhotoPlaceholder({
  alt,
  className,
}: {
  alt: string
  className?: string
}) {
  return (
    <div
      role="img"
      aria-label={alt}
      className={cn(
        "flex items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground",
        className,
      )}
    >
      <ImageIcon aria-hidden className="size-6" />
    </div>
  )
}

export { PhotoPlaceholder }
