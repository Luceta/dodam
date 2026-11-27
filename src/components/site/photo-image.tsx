"use client"

import Image from "next/image"
import { useLayoutEffect, useRef, useState } from "react"

import { useReadyGate } from "@/components/site/ready-gate"
import { cn } from "@/lib/utils"

// 칸을 채우는 사진 한 장(next/image fill). 칸(relative, 비율, 바탕)은 부르는 쪽이 둔다.
// - 아직 받지 못한 사진은 숨겨 두었다가 다 받으면 0.3초에 걸쳐 나타난다(사용자 결정 2026-11-27).
//   회색 칸에서 사진으로 뚝 바뀌지 않게 한다. 이미 받아 둔 사진은 처음부터 보인다.
// - 서버가 보낸 화면에서는 숨기지 않는다. 스크립트가 켜지기 전이나 꺼진 브라우저에서도 사진이 보인다.
// - priority: 첫 화면 사진. 글과 동시에 받기 시작하고, 다 받으면(또는 못 받으면) 게이트(ready-gate.tsx)에 알린다.
function PhotoImage({
  src,
  alt,
  sizes,
  priority,
  className,
}: {
  src: string
  alt: string
  sizes: string
  priority?: boolean
  className?: string
}) {
  const imageRef = useRef<HTMLImageElement>(null)
  const [phase, setPhase] = useState<"shown" | "waiting" | "arrived">("shown")
  const notifyReady = useReadyGate()
  const notified = useRef(false)

  function settle() {
    setPhase((current) => (current === "waiting" ? "arrived" : current))
    if (!priority || notified.current) return
    notified.current = true
    notifyReady?.()
  }

  // 화면에 그려지기 전에 확인한다: 이미 받아 둔 사진이면 그대로 보이고, 아니면 숨기고 기다린다
  useLayoutEffect(() => {
    const image = imageRef.current
    if (!image) return
    if (image.complete) settle()
    else setPhase("waiting")
    // 처음 그려질 때 한 번만 확인한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Image
      ref={imageRef}
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      // 첫 화면의 큰 사진: 미리 받고 우선순위를 높인다(Next 16 에서 priority 는 preload 로 바뀌었다, next 문서 image.md)
      preload={priority}
      fetchPriority={priority ? "high" : undefined}
      loading={priority ? "eager" : undefined}
      onLoad={settle}
      onError={settle}
      className={cn(
        phase === "waiting" && "opacity-0",
        phase === "arrived" &&
          "transition-opacity duration-300 motion-reduce:transition-none",
        className,
      )}
    />
  )
}

export { PhotoImage }
