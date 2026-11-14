"use client"

import { useNav } from "@payloadcms/ui"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect } from "react"

import { cn } from "@/lib/utils"

import { navCurrent } from "./staff-nav-path"

// 어드민 왼쪽 메뉴의 모양(어드민 와이어프레임 버전 8 사이드바, 사용자 결정 2026-11-14).
// Payload 기본 메뉴는 한 줄 25px 에 간격이 없어 붙어 보였다. 여기서는 맨 위에 "도담 관리자", 그 아래 메뉴를
// 한 줄 44px(누르는 대상 44px 이상, PRD 6-1. 메뉴가 화면을 덮는 좁은 폭에서는 48px)·줄 사이 4px 로 두고,
// 지금 보고 있는 메뉴를 초록 바탕으로 표시한다.
// - 크기는 rem 이 아니라 px 로 적는다. Payload 는 자기 화면(계정 화면 등)에서 html 글자 크기를 13px 로 두어
//   rem 으로 적으면 그 화면에서만 메뉴가 줄어든다.
// - 이 메뉴는 .dodam-admin 밖(Payload 사이드바 안)에 그려져 기본 초기화가 걸리지 않는다. 필요한 값은 여기서 다 적는다.
// - 기본 글자색은 Payload 사이드바 색을 물려받는다. 사이드바 바탕은 Payload 테마를, 우리 토큰은 기기 설정을 따라서
//   둘이 다를 때(계정 화면에서 테마를 직접 고른 경우) 토큰 글자색만 쓰면 바탕과 글자가 같은 밝기가 된다.
//   바탕을 우리가 깔 때(hover·현재 메뉴)만 바탕과 글자를 토큰 한 쌍으로 함께 쓴다.
// - opacity-100: Payload 는 눌러서 포커스가 간 링크를 opacity .8 로 흐리게 한다. 방금 누른 현재 메뉴가 흐려지지 않게 한다.
// - 현재 메뉴는 주소로 판정해 클라이언트에서 그린다(서버 컴포넌트는 지금 주소를 받지 않는다).
export type StaffNavItem = { href: string; label: string }

// Payload 가 사이드바를 화면 전체 메뉴로 바꾸는 폭(그 아래에서는 주소가 바뀔 때만 메뉴를 닫는다)
const FULL_SCREEN_MENU = "(max-width: 768px)"
const SIDE_MENU = "(min-width: 769px)"

// 넓은 화면에서는 메뉴를 늘 펼쳐 둔다(펼치고 접는 버튼은 없앴다, (payload)/custom.scss).
// Payload 는 1440px 이하에서 화면을 열 때·창 크기가 바뀔 때 메뉴를 접고, 접힌 메뉴는 눌리지 않게(inert) 막는다.
// 그래서 접힐 때마다 다시 펼친다(navOpen 이 바뀌면 다시 확인한다).
function useKeepNavOpen() {
  const { navOpen, setNavOpen } = useNav()
  useEffect(() => {
    const wide = window.matchMedia(SIDE_MENU)
    const keepOpen = () => {
      if (wide.matches) setNavOpen(true)
    }
    if (!navOpen) keepOpen()
    wide.addEventListener("change", keepOpen)
    return () => wide.removeEventListener("change", keepOpen)
  }, [navOpen, setNavOpen])
  return setNavOpen
}

function StaffNav({
  items,
  className,
}: {
  items: readonly StaffNavItem[]
  /** 글꼴 변수(next/font) 클래스. 서버 컴포넌트가 넘긴다 */
  className?: string
}) {
  const pathname = usePathname() ?? ""
  const setNavOpen = useKeepNavOpen()
  return (
    <div className={cn("flex w-full flex-col gap-[4px] font-sans", className)}>
      {/* 왼쪽 끝을 메뉴 칸(현재 메뉴의 초록 바탕)의 왼쪽 테두리와 같은 선에 맞춘다(사용자 지적 2026-11-14) */}
      <p className="m-0 pr-[16px] pb-[16px] font-heading text-[18px] leading-[28px] font-bold">
        도담 관리자
      </p>
      {items.map(({ href, label }) => {
        const current = navCurrent(href, pathname)
        return (
          <Link
            key={href}
            href={href}
            aria-current={current}
            // 좁은 화면에서 지금 메뉴를 다시 누르면 주소가 그대로라 메뉴가 닫히지 않는다. 직접 닫는다
            onClick={() => {
              if (
                current === "page" &&
                window.matchMedia(FULL_SCREEN_MENU).matches
              ) {
                setNavOpen(false)
              }
            }}
            className={cn(
              "flex min-h-[44px] w-full items-center rounded-[6px] px-[16px] py-[8px] text-[16px] leading-[24px] break-keep no-underline opacity-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-md:min-h-[48px]",
              current
                ? "bg-primary font-medium text-primary-foreground hover:bg-main-hover active:bg-main-hover"
                : "hover:bg-accent hover:text-foreground active:bg-accent active:text-foreground",
            )}
          >
            {label}
          </Link>
        )
      })}
    </div>
  )
}

export { StaffNav }
