import type { Metadata } from "next"

// 두 404(global-not-found, (frontend)/not-found)와 notFound() 를 부르는 상세 페이지의 generateMetadata 가 같은 제목을 쓰도록 한곳에 둔다.
// noindex meta 는 Next 가 404 응답에 자동으로 붙인다.
// absolute: 레이아웃 title.template(" — 도담정신건강의학과")이 붙어 병원명이 두 번 나오지 않게 한다
const notFoundMetadata: Metadata = {
  title: { absolute: "찾으시는 페이지가 없습니다 — 도담정신건강의학과" },
}

// 404 본문은 세 줄만 둔다(사용자 확정 2026-11-02).
// - 기술 용어 "404" 라벨과 본문 버튼(홈으로·전화)은 두지 않는다. 홈은 머리말 로고·주 메뉴로, 전화는 고정 바·꼬리말로 갈 수 있다
//   (GOV.UK Page not found 패턴, WCAG 2.4.5 여러 가지 방법). 공통 머리말·꼬리말·고정 바는 유지한다(WCAG 3.2.3).
// - (frontend)/not-found.tsx(notFound() 호출)와 global-not-found(어느 경로와도 안 맞는 주소)가 같이 쓴다.
// - 서버 컴포넌트라 본문이 HTML 에 그대로 들어가고 클라이언트 JS 를 더하지 않는다.
// - 제목은 break-keep: 360px 에서 "없습\n니다"처럼 낱말 중간이 끊기지 않게 한다
function NotFoundContent() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-start gap-4 px-4 side-bar-gutter py-10 md:px-6 md:py-16"
    >
      <h1 className="font-heading text-display-2 break-keep text-foreground">
        찾으시는 페이지가 없습니다
      </h1>
      <p className="text-body text-muted-foreground">
        주소가 바뀌었거나 삭제된 페이지입니다.
      </p>
      <p className="text-body text-muted-foreground">
        주소를 직접 입력하셨다면 바르게 입력했는지 확인해 주세요.
      </p>
    </main>
  )
}

export { NotFoundContent, notFoundMetadata }
