import Link from "next/link"
import { Fragment } from "react"

// 하위 페이지 위치 표시. 예: 홈 › 의료진 › 임미정 원장
// 마지막 항목은 현재 페이지라 링크가 아니다(aria-current).
// 링크는 44×44px 이상(PRD 6-1). "홈"처럼 짧은 글자는 링크 폭을 늘리면 화살표와 사이가 벌어지므로,
// 글자 가운데에 겹친 44px 가상 요소(after)로 누르는 폭만 넓힌다. 겹치는 곳은 뒤 항목(relative)이 위에 그려진다.
function Breadcrumb({
  items,
}: {
  items: readonly { label: string; href?: string }[]
}) {
  return (
    <nav aria-label="현재 위치" className="text-label text-muted-foreground">
      <ol className="flex flex-wrap items-center">
        <li>
          <Link
            href="/"
            className="relative inline-flex min-h-11 items-center transition-colors after:absolute after:inset-y-0 after:left-1/2 after:w-11 after:-translate-x-1/2 hover:text-main-hover active:text-main-hover"
          >
            홈
          </Link>
        </li>
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <Fragment key={item.label}>
              <li aria-hidden className="px-1">
                ›
              </li>
              <li>
                {item.href && !isLast ? (
                  <Link
                    href={item.href}
                    className="relative inline-flex min-h-11 items-center transition-colors after:absolute after:inset-y-0 after:left-1/2 after:w-11 after:-translate-x-1/2 hover:text-main-hover active:text-main-hover"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-current={isLast ? "page" : undefined}
                    className="relative text-foreground"
                  >
                    {item.label}
                  </span>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}

export { Breadcrumb }
