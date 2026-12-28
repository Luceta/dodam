import type { Metadata, Viewport } from "next";
import "./globals.css";
import { DynamicMarker } from "@/components/site/dynamic-marker";
import { FontLoader } from "@/components/site/font-loader";
import { PhotoWarmup } from "@/components/site/photo-warmup";
import { SiteShell } from "@/components/site/site-shell";
import { searchVerification } from "@/lib/content/data/search-verification";
import {
  getClinicHours,
  getClinicInfo,
  getHomeHero,
} from "@/lib/content/queries";
import { readOrHide } from "@/lib/content/read-or-hide";
import { SITE_NAME, baseOpenGraph, clinicDescription } from "@/lib/metadata";
import { getSiteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import tokens from "../../../docs/design-system/tokens.json";

// 잠정 사이트명. 의원·연구소 중 무엇을 강조할지는 아직 정하지 않았다.
// 페이지별 제목·설명·canonical 은 각 페이지가 pageMetadata() 로 정한다(PRD F015). 여기는 공통 기본값이다.
// - metadataBase: 요청 Host 로 만든 사이트 주소(src/lib/site.ts). 도메인을 붙이면 다시 배포하지 않고 그 주소가 된다
// - 소유 확인 코드: src/lib/content/data/search-verification.ts 의 값. 값이 있을 때만 나간다
// - 설명: 병원 정보를 못 읽으면(DB 정지 등) 설명만 뺀다. 던지면 모든 화면의 본문이 오류 화면으로 바뀐다
// headers() 를 읽어 요청 시점에 돌므로 body 에 DynamicMarker 를 둔다(Cache Components 규칙)
export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = await getSiteUrl();
  const description = await readOrHide("공통 설명 읽기", async () =>
    clinicDescription(
      ...(await Promise.all([
        getClinicInfo(),
        getClinicHours(),
        getHomeHero(),
      ])),
    ),
  );
  const verification = searchVerification;
  return {
    metadataBase: new URL(siteUrl),
    title: { default: SITE_NAME, template: `%s — ${SITE_NAME}` },
    description,
    openGraph: { ...baseOpenGraph, title: SITE_NAME, description, url: "/" },
    twitter: { card: "summary_large_image" },
    verification: {
      ...(verification.google ? { google: verification.google } : {}),
      ...(verification.naver
        ? { other: { "naver-site-verification": verification.naver } }
        : {}),
    },
  };
}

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
    <html lang="ko" className={cn("h-full", "antialiased", "font-sans")}>
      <head>
        <FontLoader />
      </head>
      <body className="min-h-full flex flex-col pb-14 xl:pb-0">
        <SiteShell>{children}</SiteShell>
        {/* 메뉴 화면의 첫 사진을 한가할 때 미리 받아 둔다 */}
        <PhotoWarmup />
        <DynamicMarker />
      </body>
    </html>
  );
}
