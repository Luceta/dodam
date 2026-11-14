import { Menu, X } from "lucide-react"
import Link from "next/link"

import { LinkButton } from "@/components/site/link-button"
import { LinkPendingBar } from "@/components/site/link-pending-bar"
import { MobileMenuCloser } from "@/components/site/mobile-menu-closer"
import { MobileMenuLinks } from "@/components/site/mobile-menu-links"
import { getNavItems, intakeHref } from "@/components/site/nav-items"
import { SiteLogo } from "@/components/site/site-logo"
import { getClinicInfo } from "@/lib/content/queries"

// 머리말(F001): 로고 + 기관명 2줄, 메뉴 7개 + 초진 접수 주 버튼.
// 모바일은 ☰. 펼침은 <details> 라 JS 없이 열고 닫힌다. 링크 이동·뒤로 가기·Esc 때 닫기는 MobileMenuCloser 가 맡는다.
async function SiteHeader() {
  const [clinicInfo, navItems] = await Promise.all([
    getClinicInfo(),
    getNavItems(),
  ])
  const [name, subName] = clinicInfo.clinicNames

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex min-h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/" className="flex min-h-11 items-center gap-3">
          <SiteLogo />
          <span className="flex flex-col leading-tight">
            <span className="font-heading text-body-lg leading-snug font-bold text-foreground">
              {name}
            </span>
            <span className="text-caption text-muted-foreground">
              {subName}
            </span>
          </span>
        </Link>

        <nav aria-label="주 메뉴" className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-11 items-center rounded-lg px-3 text-label text-foreground transition-colors hover:text-main-hover active:text-main-hover focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item.label}
              <LinkPendingBar />
            </Link>
          ))}
          {/* 머리말에서는 보이는 높이만 36px 로 줄이고, 누르는 영역 44px 은 after 로 채운다 */}
          <LinkButton
            href={intakeHref}
            className="relative ml-2 h-9 min-h-0 px-3 after:absolute after:inset-x-0 after:top-1/2 after:h-11 after:-translate-y-1/2"
          >
            초진 접수
          </LinkButton>
        </nav>

        <details className="group lg:hidden">
          {/* 열림 여부는 <details> 가 보조기기에 알려 주므로 이름은 "메뉴" 하나로 둔다.
              열리면 CSS(group-open)만으로 ☰ → ✕ 아이콘을 바꾼다. */}
          <summary
            aria-label="메뉴"
            className="flex size-11 cursor-pointer list-none items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-accent active:bg-accent [&::-webkit-details-marker]:hidden"
          >
            <Menu
              aria-hidden
              className="size-6 group-open:hidden"
              strokeWidth={1.5}
            />
            <X
              aria-hidden
              className="hidden size-6 group-open:block"
              strokeWidth={1.5}
            />
          </summary>
          <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-background px-4 pt-2 pb-6 md:px-6">
            <MobileMenuLinks />
          </div>
          <MobileMenuCloser />
        </details>
      </div>
    </header>
  )
}

export { SiteHeader }
