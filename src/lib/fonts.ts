import { Geist_Mono, Gowun_Batang, Noto_Sans_KR } from "next/font/google"

// 본문: Noto Sans KR 가변 폰트. next/font 가 빌드 때 받아 우리 서버에서 내려주므로 방문자 브라우저는 구글에 요청하지 않는다.
// 한글 글리프는 구글 CSS 의 unicode-range 조각으로 함께 받고, subsets 에는 미리 받을 latin 만 적는다(목록에 korean 이 없다).
// fallback 에는 제네릭만 둔다 — next/font 가 해시 패밀리명으로 로드하므로
// 리터럴 폰트 이름은 사용자 기기에 설치된 폰트만 가리킨다.
// 크기 보정된 로컬 폴백은 adjustFontFallback 이 자동 생성한다.
export const notoSansKr = Noto_Sans_KR({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
})

// 제목: 고운바탕(명조). 제목 요소에 font-heading 을 붙여야 화면에 나온다.
export const gowunBatang = Gowun_Batang({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-heading",
  display: "swap",
  fallback: ["serif"],
})

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

// <html> 에 붙일 폰트 변수 클래스. (frontend) 레이아웃과 global-not-found 가 같이 쓴다.
export const fontVariables = [
  notoSansKr.variable,
  gowunBatang.variable,
  geistMono.variable,
]
