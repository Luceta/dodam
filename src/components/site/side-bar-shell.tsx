"use client"

import { useEffect, useState, type ReactNode } from "react"

import { cn } from "@/lib/utils"

// className 은 비교 화면(/dev/side-bar-compare)에서 고정 위치를 풀 때만 쓴다
function SideBarShell({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])

  return (
    <nav
      aria-label="바로 연결"
      data-scrolled={scrolled}
      className={cn(
        "fixed top-[150px] right-[clamp(0.5rem,1vw,0.75rem)] z-30 flex min-w-0 w-[clamp(3.625rem,calc(1.23vw_+_3.025rem),4.5rem)] flex-col items-center rounded-full border border-border bg-card py-[clamp(0.5rem,calc(0.7vw_+_0.325rem),0.75rem)] transition-[top,width] duration-[600ms] ease-out motion-reduce:transition-none data-[scrolled=true]:top-[25dvh]",
        className,
      )}
    >
      {children}
    </nav>
  )
}

export { SideBarShell }
