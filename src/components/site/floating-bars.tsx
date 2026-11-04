import Link from "next/link"

import { ContactIcon } from "@/components/site/contact-icon"
import { getContactLinks } from "@/components/site/contact-links"
import { intakeHref } from "@/components/site/nav-items"
import { ClipboardList } from "lucide-react"
import { SideBarShell } from "@/components/site/side-bar-shell"
import { getClinicInfo } from "@/lib/content/queries"
import { cn } from "@/lib/utils"

// 오른쪽 고정 바(F014): 둥근 캡슐에 항목 6개. 모든 화면 폭에서 보인다(사용자 결정 2026-11-02).
// 항목은 모두 <a> 자체가 정원이다. 마우스를 올리거나 누르면 원이 대표색(main)으로 칠해지고 글자·선 아이콘은 흰색이 된다.
// 평소에 칠해진 항목은 없다(전화도 hover 때만 칠해진다). 브랜드 아이콘은 hover 에서도 제 색을 지킨다.
// - 1280px(xl) 이상: 원 56px(이전과 같은 크기) 안에 아이콘 16px + 라벨(최대 두 줄 8.5px)이 들어간다. 캡슐 폭은 SideBarShell 의 clamp 를 따른다
// - 1280px 미만: 원 44~52px 안에 아이콘만 둔다. 이 크기에서는 라벨이 원 밖으로 나가 깨지므로 화면에서만 숨기고,
//   이름은 aria-label·title 로 남긴다(전화는 번호까지 읽힌다)
// 모양은 /dev/side-bar-compare 에서 비교했고 기본은 "compact"(간격·아이콘 크기)이다(사용자 결정 2026-11-02). 카톡 라벨은 한 줄 "병원"·"연구소"다(2026-11-03).
// - label: 브랜드 색 아이콘(카카오 노란 원, 네이버 초록 타일, 인스타그램 컬러). 위치·전화 아이콘은 우리 대표색
// - icon: 모든 폭에서 라벨 없이 아이콘만
// - mono: 참고 사이트(밝은봄) 방식. 채운 단색 아이콘을 모두 우리 대표색(올리브)으로 칠한다
// - compact(기본): label 과 같고 라벨 글자 크기·간격만 다르다(문구는 compactLabel). 글자 10px, 아이콘과 라벨 사이 8px(디자인 시스템 space-2)
//   위치·전화는 가는 선 대신 대표색의 채운 아이콘(barIcon)이다. 4px 는 육안으로 붙어 보여 8px 로 늘렸다
// 아이콘과 라벨 사이: 두 줄 라벨(label·mono)은 56px 원 안에서 글자가 잘리지 않는 최대가 2px 라 간격 규칙(4px 단위)의 예외다
// preview 는 비교 화면에서 고정 위치를 푼다. shortLabel 의 줄바꿈은 whitespace-pre-line 으로 둔다.
// 현재 페이지 표시는 와이어프레임에 없다. 캡슐은 디자인 시스템 radius-pill(rounded-full)이다.
// - square(비교안): compact 와 같은 문구·크기(글자 10px · 아이콘 18px · 간격 8px)를 모든 칸에 똑같이 쓰고,
//   1280px 이상 hover 모양만 원 대신 둥근 사각형(rounded-xl)이다. 아래쪽이 좁아지지 않아 두 줄 라벨도 간격을 줄이지 않는다
type SideBarVariant = "label" | "compact" | "icon" | "mono" | "square"

// 원 크기: 1280px 미만은 이전 전화 원과 같은 44~52px, xl 이상에서 라벨이 있으면 56px
const sideBarCircle = "size-[clamp(2.75rem,calc(0.8vw_+_2.3625rem),3.25rem)]"
const sideBarCircleWithLabel = "xl:size-14"
// 아이콘 크기: 아이콘만 있으면 20~24px, xl 이상 라벨과 함께면 두 줄 라벨 14px · 한 줄 라벨 18px
const sideBarIcon = "size-[clamp(1.25rem,calc(0.5vw_+_1.01rem),1.5rem)]"
const sideBarIconTwoLine = "xl:size-3.5"
const sideBarIconOneLine = "xl:size-[1.125rem]"
async function SideBar({
  variant = "compact",
  preview = false,
  hoverKey,
}: {
  variant?: SideBarVariant
  preview?: boolean
  // 비교 화면에서 hover 상태를 고정해 보여 줄 항목 key
  hoverKey?: string
}) {
  const mono = variant === "mono"
  const compact = variant === "compact"
  const square = variant === "square"
  const withLabel = variant !== "icon"
  const info = await getClinicInfo()
  const { sideBarLinks, kakaoClinicLink, kakaoLabLink, phoneLink } =
    getContactLinks(info)
  const kakaoKeys = new Set([kakaoClinicLink.key, kakaoLabLink.key])
  return (
    <SideBarShell className={preview ? "static" : undefined}>
      {sideBarLinks.map((link, index) => {
        const { key, label, shortLabel, compactLabel, href, external } = link
        const isPhone = key === phoneLink.key
        const text =
          compact || square
            ? (compactLabel ?? shortLabel ?? label)
            : (shortLabel ?? label)
        // 두 줄 라벨은 원 아래쪽이 좁아 hover 원 밖으로 삐져나온다. compact 에서 두 줄이면 글자는 10px 그대로 두고
        // 아이콘 14px · 간격 2px · 줄 높이 1 로 줄이고, 아래 여백 10px 로 묶음을 5px 올려 넓은 가운데에 둔다(2026-11-03 실측 여유 2.5px)
        const oneLine = (compact && !text.includes("\n")) || square
        const twoLineCompact = compact && !oneLine
        // 카톡 두 칸은 아이콘이 같아 헷갈리므로 1280px 미만에서도 라벨(병원·연구소)을 둔다(사용자 결정 2026-11-03).
        // 아이콘은 다른 칸과 같은 크기를 두고, 작은 원(44~52px) 안에 들어가게 그 폭에서는 간격 2px · 줄 높이 1 로 줄인다.
        // 1280px 이상은 다른 칸과 같다
        const alwaysLabel = withLabel && kakaoKeys.has(key)
        // 색이 정해져 있지 않은 아이콘(위치·전화)과 단색 안의 모든 아이콘은 우리 대표색이고, hover 원 위에서는 흰색이 된다
        const ownColor = mono || !link.brand
        const forced = preview && hoverKey === key
        const iconColor = ownColor
          ? forced
            ? "text-primary-foreground"
            : "text-primary group-hover:text-primary-foreground group-active:text-primary-foreground"
          : undefined
        // 내부 경로(오시는 길)는 Link 로 클라이언트 이동하고, 전화·외부 링크는 a 로 둔다(BottomBar 와 같은 규칙)
        const isInternal = href.startsWith("/")
        const linkProps = {
          "aria-label": isPhone ? `${label} ${info.phone}` : label,
          title: isPhone ? info.phone : label,
          className: cn(
            "group flex shrink-0 flex-col items-center justify-center rounded-full text-foreground transition-colors duration-200 hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:bg-primary active:text-primary-foreground",
            sideBarCircle,
            alwaysLabel && "gap-0.5",
            square && "xl:rounded-xl",
            forced && "bg-primary text-primary-foreground",
            withLabel &&
              cn(
                sideBarCircleWithLabel,
                oneLine ? "xl:gap-2" : "xl:gap-0.5",
                twoLineCompact && "xl:pb-2.5",
              ),
          ),
        }
        const content = (
          <>
            <ContactIcon
              link={link}
              mono={mono}
              bar
              className={cn(
                sideBarIcon,
                withLabel &&
                  (oneLine ? sideBarIconOneLine : sideBarIconTwoLine),
                // 카톡 원은 같은 칸의 둥근 사각 타일(네이버·인스타)과 면적이 같으려면 지름이 한 변의 약 1.09배여야 한다.
                // 1280px 미만은 타일의 scale-110 을 그대로 쓰고, 1280px 이상은 확대 대신 지름 20px(18px 타일과 같은 면적)로 둔다(2026-11-03 실측)
                kakaoKeys.has(key) &&
                  withLabel &&
                  oneLine &&
                  "xl:size-5 xl:scale-100",
                iconColor,
              )}
            />
            {withLabel ? (
              <span
                aria-hidden
                className={cn(
                  "text-center tracking-tight whitespace-pre-line",
                  alwaysLabel ? "block" : "hidden xl:block",
                  // compact 는 모든 항목이 10px 로 같다(사용자 결정 2026-11-03)
                  compact || square ? "text-[0.625rem]" : "text-[0.5313rem]",
                  // 줄 높이는 글자 크기 뒤에 둔다. cn 이 글자 크기 뒤에 오는 클래스만 남기고 앞의 leading 은 지운다
                  twoLineCompact
                    ? "leading-none"
                    : square
                      ? "leading-[1.2]"
                      : "leading-[1.1]",
                  // 카톡 칸은 1280px 미만에서 줄 높이 1 (뒤에 두어야 앞의 leading 을 덮는다)
                  alwaysLabel && !square && "leading-none xl:leading-[1.1]",
                )}
              >
                {text}
              </span>
            ) : null}
          </>
        )
        return (
          <div
            key={key}
            className={cn(
              "mx-0.5 flex w-[calc(100%_-_0.25rem)] items-center justify-center py-0.5",
              index < sideBarLinks.length - 1 && "border-b border-border",
            )}
          >
            {isInternal ? (
              <Link href={href} {...linkProps}>
                {content}
              </Link>
            ) : (
              <a
                href={href}
                {...linkProps}
                {...(external && { target: "_blank", rel: "noreferrer" })}
              >
                {content}
              </a>
            )}
          </div>
        )
      })}
    </SideBarShell>
  )
}

const bottomItemClass =
  "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-caption text-foreground hover:bg-accent"

// 모바일 하단 고정 바(F014): 전화·카카오톡·오시는 길·초진 접수 4개. 좁은 화면에서도 접수 버튼을 바로 쓸 수 있게 유지한다.
// 와이어프레임 HomeJFix: 흰 바탕 + 위쪽 선이고, 초진 접수만 main 색 글자·굵게다(칸을 칠하지 않는다).
async function BottomBar() {
  const { phoneLink, locationLink, kakaoClinicLink } = getContactLinks(
    await getClinicInfo(),
  )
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
        href={kakaoClinicLink.href}
        target="_blank"
        rel="noreferrer"
        className={bottomItemClass}
      >
        <ContactIcon link={kakaoClinicLink} className="size-5" />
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
