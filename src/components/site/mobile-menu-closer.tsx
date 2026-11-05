"use client"

import { useEffect, useRef } from "react"

// 모바일 메뉴(<details>)를 닫는 동작만 맡는다. 머리말은 레이아웃에 남아 페이지를 옮겨도
// 열림 상태가 유지되므로, 메뉴 안 링크를 누르거나 뒤로 가기를 하면 닫고, Esc 로도 닫는다.
// usePathname 대신 이벤트로 닫아 Suspense 경계가 필요 없게 둔다(Cache Components).
function MobileMenuCloser() {
  const markerRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const details = markerRef.current?.closest("details")
    if (!details) return

    const close = () => {
      details.open = false
    }
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element).closest("a")) close()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !details.open) return
      close()
      details.querySelector("summary")?.focus()
    }

    details.addEventListener("click", onClick)
    document.addEventListener("keydown", onKeyDown)
    window.addEventListener("popstate", close)
    return () => {
      details.removeEventListener("click", onClick)
      document.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("popstate", close)
    }
  }, [])

  return <span ref={markerRef} hidden />
}

export { MobileMenuCloser }
