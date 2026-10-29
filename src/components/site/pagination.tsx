import Link from "next/link"

import { cn } from "@/lib/utils"

// 페이지 번호 링크. href 만 가진 정적 마크업이고 데이터 연결은 Task 011·014·016 이 한다.
function Pagination({
  current,
  total,
  hrefFor,
}: {
  current: number
  total: number
  hrefFor: (page: number) => string
}) {
  const pages = Array.from({ length: total }, (_, index) => index + 1)

  return (
    <nav aria-label="페이지 이동">
      <ul className="flex flex-wrap justify-center gap-1">
        {pages.map((page) => (
          <li key={page}>
            <Link
              href={hrefFor(page)}
              aria-current={page === current ? "page" : undefined}
              className={cn(
                "flex size-11 items-center justify-center rounded-lg text-label",
                page === current
                  ? "bg-primary text-primary-foreground hover:bg-main-hover active:bg-main-hover"
                  : "text-foreground hover:bg-main-hover hover:text-primary-foreground active:bg-main-hover active:text-primary-foreground",
              )}
            >
              {page}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export { Pagination }
