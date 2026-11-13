// 공개 화면의 웹 글꼴(Noto Sans KR · 고운바탕)을 화면을 막지 않게 받는다(Task 018, 사용자 결정 2026-11-13 A안).
// 글꼴 선언(public/fonts/v1/fonts.css, 조각 314개 선언 · 압축 52KB)을 <head> 의 일반 스타일로 두면 첫 화면이 그만큼 늦는다.
// - 첫 방문: 화면을 먼저 기기 기본 글꼴로 그리고, 선언은 뒤에서 받아(media="print" → "all") 글꼴이 준비되면 바뀐다.
// - 다시 방문: 선언과 글꼴이 브라우저에 저장돼 있으므로 처음부터 웹 글꼴로 그린다(blocking="render", 지원 브라우저).
// - 스크립트를 끈 브라우저: <noscript> 의 일반 스타일로 받는다.
// 글꼴 파일을 바꾸면 폴더 이름(v1)과 아래 버전을 함께 올린다. /fonts 는 오래 저장되게 내려 준다(next.config.ts).
// 관리자 화면은 next/font(src/lib/fonts.ts)를 그대로 쓴다.
const FONT_VERSION = "v1"
const FONT_CSS = `/fonts/${FONT_VERSION}/fonts.css`

const loadScript = `(function(){var l=document.createElement("link"),k="dodam-fonts",v="${FONT_VERSION}",seen=false;l.rel="stylesheet";l.href="${FONT_CSS}";try{seen=localStorage.getItem(k)===v}catch(e){}if(seen){l.setAttribute("blocking","render")}else{l.media="print";l.onload=function(){l.media="all";try{localStorage.setItem(k,v)}catch(e){}}}document.head.appendChild(l)})()`

function FontLoader() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: loadScript }} />
      <noscript>
        {/* 스크립트가 꺼진 브라우저용 대체 경로다 */}
        <link rel="stylesheet" href={FONT_CSS} />
      </noscript>
    </>
  )
}

export { FontLoader }
