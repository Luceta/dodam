// 공개 화면의 웹 글꼴(Noto Sans KR · 고운바탕)을 화면을 막지 않게 받는다(Task 018, 사용자 결정 2026-11-13 A안).
// 글꼴 선언(public/fonts/v1/fonts-3.css, 조각 314개 선언 + 잘라 넣은 글꼴 · gzip 약 180KB)을 <head> 의 일반 스타일로 두면 첫 화면이 그만큼 늦는다.
// - 첫 방문: 화면을 먼저 기기 기본 글꼴로 그리고, 선언은 뒤에서 받아(media="print" → "all") 글꼴이 준비되면 바뀐다.
// - 다시 방문: 선언과 글꼴이 브라우저에 저장돼 있으므로 처음부터 웹 글꼴로 그린다(blocking="render", 지원 브라우저).
// - 스크립트를 끈 브라우저: <noscript> 의 일반 스타일로 받는다.
// 글꼴 파일을 바꾸면 폴더 이름(v1)과 아래 버전을 함께 올린다. /fonts 는 오래 저장되게 내려 준다(next.config.ts).
// 선언 파일만 바꾸면(글꼴 파일은 그대로) 선언 파일 이름의 번호와 FONT_CSS_REVISION 만 올린다. 방문자가 글꼴을 다시 받지 않는다.
// 관리자 화면은 next/font(src/lib/fonts.ts)를 그대로 쓴다.
//
// 글자가 기본 글꼴로 먼저 그려졌다가 바뀌어 튀어 보이지 않게 한다(사용자 결정 2026-11-28: 제목, 이어서 본문. 홈 제목 48px 실측 0.1~0.24초).
// 공개 화면에 쓰는 글자만 잘라 낸 글꼴(제목 Gowun Batang Core 약 42KB, 본문 Noto Sans KR Core 약 82KB)을
// 선언 파일 끝에 직접 넣었다(scripts/build-core-fonts.py). 목록에 없는 글자는 원래 조각을 받아 쓴다.
// 다시 방문한 화면은 이 글꼴이 준비될 때까지(몇 ms, 길어도 HOLD_MS) 화면 그리기를 미뤄 처음부터 웹 글꼴로 그린다.
// 받을 파일이 없어도 브라우저는 글꼴을 한 박자 늦게 적용하므로, 미루지 않으면 첫 그림은 기본 글꼴이다(2026-11-28 실측 0.1초 뒤 바뀜).
// (조각을 먼저 받게 하거나(preload) 올 때까지 글자만 비워 두는(font-display:block) 방법은 글자가 비었다 나타나서 쓰지 않는다.)
// 첫 방문은 선언을 뒤에서 받으므로 미루지 않는다. 기본 글꼴로 그렸다가 한 번 바뀐다.
const FONT_VERSION = "v1"
const FONT_CSS_REVISION = 3
const FONT_CSS = `/fonts/${FONT_VERSION}/fonts-${FONT_CSS_REVISION}.css`
const SEEN_VALUE = `${FONT_VERSION}-${FONT_CSS_REVISION}`

/** 잘라 넣은 글꼴을 기다리며 화면 그리기를 미루는 최대 시간(ms). 넘으면 그대로 그린다 */
const HOLD_MS = 400

// 한 줄로 <head> 에 넣는 스크립트. 읽기 쉽게 여기서는 나눠 적는다.
// - seen(다시 방문): 선언을 화면 그리기 전에 받고(blocking="render"), html 을 숨기는 <style> 을 넣었다가
//   잘라 넣은 글꼴(이름이 " Core" 로 끝나는 선언 전부)이 준비되면 뺀다(하나가 실패해도 나머지는 기다린다). 선언을 못 받거나 HOLD_MS 가 지나도 뺀다.
// - 첫 방문: 선언을 뒤에서 받는다(media="print" → "all").
const loadScript = [
  `(function(){var d=document,l=d.createElement("link"),k="dodam-fonts",v="${SEEN_VALUE}",seen=false;`,
  `l.rel="stylesheet";l.href="${FONT_CSS}";`,
  `try{seen=localStorage.getItem(k)===v}catch(e){}`,
  `if(seen){l.setAttribute("blocking","render");`,
  `var h=d.createElement("style"),done=false,show=function(){if(!done){done=true;h.remove()}};`,
  `h.textContent="html{visibility:hidden}";d.head.appendChild(h);setTimeout(show,${HOLD_MS});`,
  `l.onerror=show;l.onload=function(){try{var p=[];d.fonts.forEach(function(f){if(f.family.indexOf(" Core")>-1)p.push(f.load().catch(function(){}))});Promise.all(p).then(show,show)}catch(e){show()}}`,
  `}else{l.media="print";l.onload=function(){l.media="all";try{localStorage.setItem(k,v)}catch(e){}}}`,
  `d.head.appendChild(l)})()`,
].join("")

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
