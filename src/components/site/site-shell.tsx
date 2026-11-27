import type { ReactNode } from "react"

import { BottomBar, SideBar } from "@/components/site/floating-bars"
import { FontWarmup } from "@/components/site/font-warmup"
import { ReadyGateBoot } from "@/components/site/ready-gate"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"

// 공개 화면의 공통 틀: 본문 건너뛰기 링크 + 머리말 + 본문 + 꼬리말 + 고정 바.
// (frontend) 레이아웃과 global-not-found 가 같이 쓴다. main 은 각 페이지가 둔다(id="main").
function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        본문으로 건너뛰기
      </a>
      <SiteHeader />
      {children}
      <SiteFooter />
      <SideBar />
      <BottomBar />
      {/* 첫 화면인지 메뉴로 들어온 화면인지 게이트가 알게 한다(ready-gate.tsx) */}
      <ReadyGateBoot />
      {/* 다른 화면이 쓸 글꼴 조각을 한가할 때 미리 불러 둔다(font-warmup.tsx) */}
      <FontWarmup />
    </>
  )
}

export { SiteShell }
