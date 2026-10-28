import type { Metadata, Viewport } from "next";
import { Geist_Mono, Gowun_Batang } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { cn } from "@/lib/utils";
import tokens from "../../../docs/design-system/tokens.json";

// 본문: Pretendard 가변 폰트.
// fallback 에는 제네릭만 둔다 — next/font 가 해시 패밀리명으로 로드하므로
// "Noto Sans" 같은 리터럴은 사용자 기기에 설치된 폰트만 가리킨다.
// 크기 보정된 로컬 폴백은 adjustFontFallback 이 자동 생성한다.
const pretendard = localFont({
  src: "../../../public/fonts/PretendardVariable.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "45 920",
  fallback: ["system-ui", "sans-serif"],
});

// 제목: 고운바탕(명조). 제목 요소에 font-heading 을 붙여야 화면에 나온다.
const gowunBatang = Gowun_Batang({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-heading",
  display: "swap",
  fallback: ["serif"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 잠정 사이트명. 의원·연구소 중 무엇을 강조할지는 아직 정하지 않았다.
// 페이지별 제목·설명은 각 페이지를 만들 때 정한다.
export const metadata: Metadata = {
  title: "도담정신건강의학과",
};

// 모바일 브라우저 UI 색 = --background 토큰. meta 태그라 CSS 변수를 못 쓰므로
// 디자인 시스템 사양(tokens.json)의 hex 를 읽는다. 다크는 기기 설정을 따르므로 media 로 두 값을 준다.
const backgroundToken = tokens.color.tokens.find(
  (token) => token.css === "--background",
);
if (!backgroundToken?.dark) {
  throw new Error(
    "tokens.json 에 --background 토큰의 라이트·다크 값이 없습니다.",
  );
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: backgroundToken.hex },
    { media: "(prefers-color-scheme: dark)", color: backgroundToken.dark.hex },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={cn(
        "h-full",
        "antialiased",
        "font-sans",
        pretendard.variable,
        gowunBatang.variable,
        geistMono.variable,
      )}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
