"use client"

import { useEffect, useState, type ReactNode } from "react"

function SideBarShell({ children }: { children: ReactNode }) {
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
      className="fixed top-[150px] right-3 z-30 flex min-w-0 w-[72px] flex-col items-center rounded-full border border-border bg-card py-3 transition-[top,width] duration-[600ms] ease-out motion-reduce:transition-none data-[scrolled=true]:top-[25dvh] max-[1281px]:w-[65px] max-[781px]:w-[58px] max-[781px]:py-2"
    >
      {children}
    </nav>
  )
}

export { SideBarShell }
