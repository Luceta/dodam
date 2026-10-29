import Link from "next/link"
import { Fragment } from "react"

// 하위 페이지 위치 표시. 예: 홈 › 의료진 › 임미정 원장
// 마지막 항목은 현재 페이지라 링크가 아니다(aria-current).
// 링크는 44×44px 이상(PRD 6-1). "홈"처럼 짧은 글자도 min-w-11 로 누르는 폭을 확보한다(글자는 왼쪽 정렬 유지).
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
            className="inline-flex min-h-11 min-w-11 items-center transition-colors hover:text-main-hover active:text-main-hover"
          >
            홈
          </Link>
        </li>
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <Fragment key={item.label}>
              <li aria-hidden className="px-2">
                ›
              </li>
              <li>
                {item.href && !isLast ? (
                  <Link
                    href={item.href}
                    className="inline-flex min-h-11 min-w-11 items-center transition-colors hover:text-main-hover active:text-main-hover"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-current={isLast ? "page" : undefined}
                    className="text-foreground"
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
