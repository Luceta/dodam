import { ArrowRight } from "lucide-react"
import Link from "next/link"

import { ContactIcon } from "@/components/site/contact-icon"
import { getContactLinks } from "@/components/site/contact-links"
import { LinkButton } from "@/components/site/link-button"
import { LinkPendingBar } from "@/components/site/link-pending-bar"
import { getNavItems, intakeHref } from "@/components/site/nav-items"
import { weekdayHoursLine } from "@/lib/content/hours"
import { getClinicHours, getClinicInfo } from "@/lib/content/queries"

// 모바일 메뉴 안쪽(PRD F001, 와이어프레임 MobileMenuGMobile):
// 메뉴 7개 + 초진 접수, 바로 연결 6개(3열 타일), 전화번호·평일 진료시간 한 줄.
async function MobileMenuLinks() {
  const [clinicInfo, clinicHours, navItems] = await Promise.all([
    getClinicInfo(),
    getClinicHours(),
    getNavItems(),
  ])
  const { quickLinks } = getContactLinks(clinicInfo)
  return (
    <>
      <nav aria-label="모바일 메뉴">
        {/* 행은 목록 행이라 hover 는 스톤 표면(bg-accent), 화살표만 main-hover.
            -mx-2·px-2: hover 표면에 여백을 주면서 글자는 패널 여백(16px)에 맞춘다. */}
        <ul className="-mx-2">
          {navItems.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="group/row flex min-h-14 items-center justify-between gap-4 border-b border-border px-2 text-body-lg text-foreground transition-colors hover:bg-accent active:bg-accent"
              >
                {item.label}
                <ArrowRight
                  aria-hidden
                  className="size-5 shrink-0 text-muted-foreground transition-colors group-hover/row:text-main-hover group-active/row:text-main-hover"
                  strokeWidth={1.5}
                />
                <LinkPendingBar />
              </Link>
            </li>
          ))}
        </ul>
        <LinkButton href={intakeHref} className="mt-4 w-full">
          초진 접수
        </LinkButton>
      </nav>

      <section aria-labelledby="quick-links-title" className="mt-6">
        <h2
          id="quick-links-title"
          className="text-caption font-semibold text-muted-foreground"
        >
          바로 연결
        </h2>
        {/* 링크 박스라 hover 는 테두리만 main-hover(README hover 적용표) */}
        <ul className="mt-2 grid grid-cols-3 gap-2">
          {quickLinks.map((link) => {
            const { key, label, href, external } = link
            return (
              <li key={key}>
                <a
                  href={href}
                  className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg border border-border bg-card px-1 text-center text-caption text-foreground transition-colors hover:border-main-hover active:border-main-hover"
                  {...(external && { target: "_blank", rel: "noreferrer" })}
                >
                  <ContactIcon link={link} className="size-5" />
                  {label}
                </a>
              </li>
            )
          })}
        </ul>
      </section>

      <p className="mt-4 flex flex-wrap items-center gap-x-1 text-caption text-muted-foreground">
        <span>Tel.</span>
        <a
          href={`tel:${clinicInfo.phone.replaceAll("-", "")}`}
          className="inline-flex min-h-11 items-center text-foreground underline underline-offset-4 transition-colors hover:text-main-hover active:text-main-hover"
        >
          {clinicInfo.phone}
        </a>
        <span aria-hidden>·</span>
        <span>{weekdayHoursLine(clinicHours)}</span>
      </p>
    </>
  )
}

export { MobileMenuLinks }
