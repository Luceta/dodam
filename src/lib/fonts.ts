import { Geist_Mono, Gowun_Batang, Noto_Sans_KR } from "next/font/google"

// 관리자 화면(src/components/admin/views/staff-view.tsx) 전용이다. 공개 화면은 같은 글꼴을 public/fonts 에 두고
// 화면을 막지 않게 받는다(src/components/site/font-loader.tsx). 공개 화면 파일에서 이 모듈을 불러오면
// 글꼴 선언이 다시 첫 화면을 막는 스타일에 들어가므로 불러오지 않는다.

// 본문: Noto Sans KR 가변 폰트. next/font 가 빌드 때 받아 우리 서버에서 내려주므로 방문자 브라우저는 구글에 요청하지 않는다.
// 한글 글리프는 구글 CSS 의 unicode-range 조각으로 함께 받고, subsets 에는 미리 받을 latin 만 적는다(목록에 korean 이 없다).
// fallback 에는 제네릭만 둔다 — next/font 가 해시 패밀리명으로 로드하므로
// 리터럴 폰트 이름은 사용자 기기에 설치된 폰트만 가리킨다.
// 크기 보정된 로컬 폴백은 adjustFontFallback 이 자동 생성한다.
// preload: false — 이 버전의 next/font 는 preload 가 켜져 있으면 한 호출의 모든 파일(한글 조각 약 90개, 1.5MB)을
// 페이지마다 미리 받는다(next 문서 font.md "preload"). 끄면 브라우저가 화면에 쓰인 글자의 조각만 받는다(Task 018 실측).
export const notoSansKr = Noto_Sans_KR({
  subsets: ["latin"],
  preload: false,
  variable: "--font-sans",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
})

// 제목: 고운바탕(명조). 제목 요소에 font-heading 을 붙여야 화면에 나온다.
export const gowunBatang = Gowun_Batang({
  subsets: ["latin"],
  preload: false,
  weight: ["400", "700"],
  variable: "--font-heading",
  display: "swap",
  fallback: ["serif"],
})

// 고정폭: /theme-preview 의 색 값 표기에만 쓴다. 다른 화면에서 미리 받지 않게 한다
export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
})

// 관리자 화면 바깥 틀에 붙일 폰트 변수 클래스.
export const fontVariables = [
  notoSansKr.variable,
  gowunBatang.variable,
  geistMono.variable,
]
