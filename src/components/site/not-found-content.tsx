import type { Metadata } from "next"
import { Phone } from "lucide-react"

import { phoneLink } from "@/components/site/contact-links"
import { AnchorButton, LinkButton } from "@/components/site/link-button"
import { clinicInfo } from "@/lib/dummy/clinic-info"

// 두 404(global-not-found, (frontend)/not-found)가 같은 제목을 쓰도록 한곳에 둔다.
// noindex meta 는 Next 가 404 응답에 자동으로 붙인다.
const notFoundMetadata: Metadata = {
  title: "찾으시는 페이지가 없습니다 — 도담정신건강의학과",
}

// 404 본문. 문구는 PRD 11-1 404 페이지, 배치는 와이어프레임 NotFoundG*(왼쪽 정렬, 버튼 2개 한 줄).
// (frontend)/not-found.tsx(notFound() 호출)와 global-not-found(어느 경로와도 안 맞는 주소)가 같이 쓴다.
// 서버 컴포넌트라 본문이 HTML 에 그대로 들어가고 클라이언트 JS 를 더하지 않는다.
// - 제목은 break-keep: 360px 에서 "없습\n니다"처럼 낱말 중간이 끊기지 않게 한다
// - 세로 여백은 간격 스케일(40·64px)만 쓴다. 버튼 줄은 설명과 24px(gap 16 + mt-2 8) 띄운다
function NotFoundContent() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-start gap-4 px-4 py-10 md:px-6 md:py-16"
    >
      <p className="text-label text-muted-foreground">404</p>
      <h1 className="font-heading text-display-2 break-keep text-foreground">
        찾으시는 페이지가 없습니다
      </h1>
      <p className="text-body text-muted-foreground">
        주소가 바뀌었거나 삭제된 페이지입니다.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <LinkButton href="/">홈으로</LinkButton>
        <AnchorButton href={phoneLink.href} variant="outline">
          <Phone aria-hidden className="size-5" strokeWidth={1.5} />
          Tel. {clinicInfo.phone}
        </AnchorButton>
      </div>
    </main>
  )
}

export { NotFoundContent, notFoundMetadata }
