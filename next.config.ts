import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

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
    // 요청마다 새로 읽는 화면(초진 접수 등)을 브라우저가 5분 동안 기억한다. 다시 들어오면 로딩 없이 바로 뜬다.
    // 기억한 화면이 뜬 뒤 새 내용으로 바꾸는 일은 RefreshWhenRemembered 가 맡는다(사용자 결정 2026-11-14)
    staleTimes: { dynamic: 300 },
  },
  cacheComponents: true,
  partialPrefetching: false,
  // Payload 관리자는 서버에서 Sec-CH-Prefers-Color-Scheme 헤더로 첫 화면의 테마를 정한다.
  // 브라우저에 이 헤더를 요청해야 다크 기기에서 라이트로 그렸다가 바뀌는 깜빡임이 줄어든다(지원 브라우저 한정)
  async headers() {
    const clientHints = [
      { key: "Accept-CH", value: "Sec-CH-Prefers-Color-Scheme" },
      { key: "Critical-CH", value: "Sec-CH-Prefers-Color-Scheme" },
    ];
    return [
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
