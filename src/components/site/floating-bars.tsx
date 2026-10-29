import Link from "next/link"

import {
  locationLink,
  phoneLink,
  sideBarLinks,
} from "@/components/site/contact-links"
import { intakeHref } from "@/components/site/nav-items"
import { ClipboardList, MessageCircle } from "lucide-react"
import { SideBarShell } from "@/components/site/side-bar-shell"
import { clinicInfo } from "@/lib/dummy/clinic-info"
import { cn } from "@/lib/utils"

const kakaoClinicUrl =
  clinicInfo.kakaoChannels.find((item) => item.name === "의원")?.url ?? ""

// 오른쪽 고정 바(F014): 둥근 캡슐에 항목 6개. 화면 폭에 따라 72·65·58px 로 줄고, 스크롤 위치는 SideBarShell 이 맡는다.
// 좁은 화면에서는 라벨과 아이콘을 함께 줄이고 터치 영역은 44px 이상 유지한다.
// 항목은 모두 같은 모양이다(아이콘 + 라벨, 사이에 가는 선). 마우스를 올리거나 누르거나 키보드 포커스가 가면
// 그 항목에 main-hover 색 동그라미가 생긴다(README hover 적용표). 평상시에는 어느 항목도 칠하지 않는다.
// 현재 페이지 표시는 와이어프레임에 없다. 캡슐은 디자인 시스템 radius-pill(rounded-full)이다.
function SideBar() {
  return (
    <SideBarShell>
      {sideBarLinks.map(({ key, label, href, external, icon: Icon }, index) => (
        <div
          key={key}
          className={cn(
            "mx-2 flex min-h-14 w-[calc(100%-1rem)] items-center justify-center max-[1281px]:mx-1 max-[1281px]:w-[calc(100%-0.5rem)] max-[781px]:min-h-11",
            index < sideBarLinks.length - 1 && "border-b border-border",
          )}
        >
          <a
            href={href}
            className="flex size-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full text-foreground transition-colors hover:bg-main-hover hover:text-primary-foreground focus-visible:bg-main-hover focus-visible:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring active:bg-main-hover active:text-primary-foreground max-[781px]:size-11"
            {...(external && { target: "_blank", rel: "noreferrer" })}
          >
            <Icon
              aria-hidden
              className="size-5 max-[781px]:size-4"
              strokeWidth={1.5}
            />
            <span className="text-[0.6875rem] leading-none whitespace-nowrap max-[781px]:text-[10px]">
              {label}
            </span>
          </a>
        </div>
      ))}
    </SideBarShell>
  )
}

const bottomItemClass =
  "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-caption text-foreground hover:bg-accent"

// 모바일 하단 고정 바(F014): 전화·카카오톡·오시는 길·초진 접수 4개. 좁은 화면에서도 접수 버튼을 바로 쓸 수 있게 유지한다.
// 와이어프레임 HomeJFix: 흰 바탕 + 위쪽 선이고, 초진 접수만 main 색 글자·굵게다(칸을 칠하지 않는다).
function BottomBar() {
  const PhoneIcon = phoneLink.icon
  const LocationIcon = locationLink.icon

  return (
    <nav
      aria-label="하단 바로 연결"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-card xl:hidden"
    >
      <a href={phoneLink.href} className={bottomItemClass}>
        <PhoneIcon aria-hidden className="size-5" strokeWidth={1.5} />
        전화
      </a>
      <a
        href={kakaoClinicUrl}
        target="_blank"
        rel="noreferrer"
        className={bottomItemClass}
      >
        <MessageCircle aria-hidden className="size-5" strokeWidth={1.5} />
        카카오톡
      </a>
      <Link href={locationLink.href} className={bottomItemClass}>
        <LocationIcon aria-hidden className="size-5" strokeWidth={1.5} />
        오시는 길
      </Link>
      <Link
        href={intakeHref}
        className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-caption font-semibold text-primary hover:bg-accent"
      >
        <ClipboardList aria-hidden className="size-5" strokeWidth={1.5} />
        초진 접수
      </Link>
    </nav>
  )
}

export { BottomBar, SideBar }
