import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

import { legacyRedirects } from "./src/lib/legacy-redirects";
import { mediaRemotePattern } from "./src/lib/media-storage";
import { securityHeaders } from "./src/lib/security-headers";

// 사진 저장소의 공개 주소. 비어 있으면(로컬 디스크) 바깥 사진 주소를 하나도 허용하지 않는다.
// 다른 저장소 값이 빠진 경우는 payload.config.ts 가 알린다. 여기서는 공개 주소만 본다
const mediaPublicUrl = process.env.MEDIA_PUBLIC_URL?.trim();

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // 어느 경로와도 맞지 않는 주소의 404 를 정적 HTML 로 내보낸다(src/app/global-not-found.tsx).
    // 루트 레이아웃이 (frontend)·(payload) 둘이라 쓰는 실험 기능이다. PRD 13-5, 확인 필요 32번.
    globalNotFound: true,
    // instant 검증(개발 모드 전용 경고)을 명시한 세그먼트에만 적용한다.
    // 기본값은 모든 페이지를 검증하는데, Payload 관리자(/admin)의 generateMetadata 가
    // 요청 시점 값을 읽어 개발 모드에서 오류 배지가 뜬다. (payload) 는 Payload 가 관리해
    // 페이지에 instant = false 를 둘 수 없다. production 빌드와 동작에는 영향이 없다.
    instantInsights: {
      validationLevel: "manual-warning",
    },
  },
  // 2차 사진(media)은 Supabase Storage 공개 bucket 주소(MEDIA_PUBLIC_URL, 예:
  // https://<ref>.supabase.co/storage/v1/object/public/media/...)에 있고 공개 화면이 이 주소를 next/image 로 바로 읽는다
  // (PRD 19장 미디어). 그 bucket 경로만 허용하고 쿼리 문자열과 다른 포트는 막는다(src/lib/media-storage.ts).
  // 주소는 빌드 때 읽으므로 바꾸면 다시 배포한다
  images: {
    remotePatterns: mediaPublicUrl ? [mediaRemotePattern(mediaPublicUrl)] : [],
  },
  // 개발 서버의 Next 표시(N 동그라미)가 기본값(왼쪽 아래)이면 관리자 사이드바의 로그아웃 버튼을 덮어 잘못 눌린다.
  // 오른쪽 아래로 옮긴다. 개발 서버에서만 보이는 표시라 배포 화면과는 상관없다
  devIndicators: { position: "bottom-right" },
  cacheComponents: true,
  partialPrefetching: false,
  // Payload 관리자는 서버에서 Sec-CH-Prefers-Color-Scheme 헤더로 첫 화면의 테마를 정한다.
  // 브라우저에 이 헤더를 요청해야 다크 기기에서 라이트로 그렸다가 바뀌는 깜빡임이 줄어든다(지원 브라우저 한정)
  // 기존 홈페이지(Creatorlink)의 한글 주소를 새 주소로 영구 이동(src/lib/legacy-redirects.ts)
  async redirects() {
    return legacyRedirects();
  },
  async headers() {
    const clientHints = [
      { key: "Accept-CH", value: "Sec-CH-Prefers-Color-Scheme" },
      { key: "Critical-CH", value: "Sec-CH-Prefers-Color-Scheme" },
    ];
    return [
      // 모든 응답의 보안 헤더(src/lib/security-headers.ts). 사진 주소는 빌드 때 읽는다
      {
        source: "/:path*",
        headers: securityHeaders({
          isDev: process.env.NODE_ENV === "development",
          mediaPublicUrl,
          mediaUploadUrl: process.env.S3_ENDPOINT,
        }),
      },
      // 공개 화면 웹 글꼴(public/fonts). 폴더 이름에 버전(v1)이 있어 바뀌지 않는 파일로 오래 저장하게 한다
      {
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      { source: "/admin", headers: clientHints },
      { source: "/admin/:path*", headers: clientHints },
      // Vercel 기본 주소(*.vercel.app)는 검색에서 뺀다. 병원 도메인만 검색에 나오게 한다(사용자 결정, robots.ts 와 같은 기준)
      {
        source: "/:path*",
        has: [{ type: "host", value: "(?<sub>.*)\\.vercel\\.app" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withPayload(nextConfig);
