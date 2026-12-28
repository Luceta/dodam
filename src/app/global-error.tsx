"use client";

import { useState } from "react";

// 루트 레이아웃까지 그리지 못했을 때의 오류 화면. (frontend)/error.tsx 와 문구·버튼이 같다(문구를 바꾸면 같이 고친다).
// 레이아웃을 대신하므로 머리말·꼬리말이 없고 globals.css 도 없다(next 문서 error.md "Global Error"). 이 파일이 없으면 영어 기본 화면이 나온다.
// - 공통 틀(SiteShell)은 병원 정보를 DB 에서 읽어 여기서 쓸 수 없다. 대신 홈으로 가는 병원 이름만 둔다
// - 관리자 화면도 이 파일을 쓴다. globals.css 를 불러오면 관리자 스타일과 섞일 수 있어 필요한 스타일만 직접 적는다
// - 색은 디자인 토큰 값이다(docs/design-system/tokens.json): background · foreground · muted-foreground · primary · primary-foreground · main-hover
const styles = `
:root { color-scheme: light dark; --bg: #F7F4EF; --ink: #23251F; --muted: #4B4E45; --main: #5D7360; --on-main: #F7F4EF; --main-hover: #43553F }
@media (prefers-color-scheme: dark) {
  :root { --bg: #191713; --ink: #EEEBE5; --muted: #AAA89E; --main: #778D79; --on-main: #191713; --main-hover: #97AC93 }
}
* { box-sizing: border-box }
body { margin: 0; background: var(--bg); color: var(--ink); font: 1rem/1.75 "Noto Sans KR Core", "Noto Sans KR", system-ui, sans-serif; word-break: keep-all }
main { max-width: 64rem; margin: 0 auto; padding: 1.5rem 1rem }
a { display: inline-flex; align-items: center; min-height: 2.75rem; color: inherit; text-decoration: none }
h1 { margin: 2.5rem 0 1rem; font: 700 2rem/2.5rem "Gowun Batang Core", "Gowun Batang", serif }
p { margin: 0 0 1rem; color: var(--muted) }
button { min-height: 2.75rem; padding: 0 1rem; border: 0; border-radius: 0.375rem; background: var(--main); color: var(--on-main); font: inherit; font-weight: 500; cursor: pointer }
button:hover { background: var(--main-hover) }
button:disabled { opacity: 0.5; cursor: default }
:focus-visible { outline: 2px solid var(--main); outline-offset: 2px }
`;

export default function GlobalError() {
  const [pending, setPending] = useState(false);

  // Next 의 retry() 로는 서버가 500 으로 보낸 첫 화면에서 회복되지 않는다(DB 가 돌아와도 "불러오는 중…"에 멈춤, 2026-12-28 확인).
  // 레이아웃부터 다시 그려야 하므로 페이지를 새로 연다. 새 화면이 뜰 때까지 표시를 유지한다
  function handleRetry() {
    setPending(true);
    window.location.reload();
  }

  return (
    <html lang="ko">
      <head>
        <title>문제가 생겼습니다 — 도담정신건강의학과</title>
        <style dangerouslySetInnerHTML={{ __html: styles }} />
      </head>
      <body>
        <main id="main">
          {/* 레이아웃이 깨진 상태라 화면 안 이동(Link) 대신 페이지를 새로 연다 */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/">도담정신건강의학과</a>
          <h1>문제가 생겼습니다</h1>
          <p>잠시 후 다시 시도해 주세요.</p>
          <button
            type="button"
            disabled={pending}
            aria-busy={pending || undefined}
            onClick={handleRetry}
          >
            {pending ? "불러오는 중…" : "다시 시도"}
          </button>
        </main>
      </body>
    </html>
  );
}
