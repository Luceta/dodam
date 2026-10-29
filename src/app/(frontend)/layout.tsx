import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteShell } from "@/components/site/site-shell";
import { fontVariables } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import tokens from "../../../docs/design-system/tokens.json";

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
      className={cn("h-full", "antialiased", "font-sans", ...fontVariables)}
    >
      <body className="min-h-full flex flex-col pb-14 xl:pb-0">
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
