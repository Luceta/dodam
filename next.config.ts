import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

import {
  netlifyBuildDefines,
  PLATFORM_DEFAULT_HOST_PATTERN,
} from "./src/lib/deploy-platform";
import { mediaRemotePattern } from "./src/lib/media-storage";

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
  async headers() {
    const clientHints = [
      { key: "Accept-CH", value: "Sec-CH-Prefers-Color-Scheme" },
      { key: "Critical-CH", value: "Sec-CH-Prefers-Color-Scheme" },
    ];
    return [
      // 공개 화면 웹 글꼴(public/fonts). 폴더 이름에 버전(v1)이 있어 바뀌지 않는 파일로 오래 저장하게 한다.
      // Netlify 는 public 파일을 CDN 이 바로 내주어 이 헤더가 닿지 않으므로 netlify.toml 에도 같은 값을 둔다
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
      // 플랫폼 기본 주소(*.vercel.app, *.netlify.app)는 검색에서 뺀다. 병원 도메인만 검색에 나오게 한다
      // (사용자 결정, robots.ts 와 같은 기준 src/lib/deploy-platform.ts). Netlify 배포 미리보기 주소도 netlify.app 이다
      {
        source: "/:path*",
        has: [{ type: "host", value: PLATFORM_DEFAULT_HOST_PATTERN }],
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
  compiler: {
    // Netlify 빌드 때만 있는 NETLIFY·CONTEXT 를 서버 코드에 글자로 넣는다(함수 실행 중에는 없다, src/lib/deploy-platform.ts).
    // 접속 IP 헤더(client-ip.ts)와 미리보기 배포의 검색 제외(site.ts)가 쓴다. defineServer 라 브라우저 코드에는 들어가지 않는다
    // (node_modules/next/dist/docs/03-architecture/nextjs-compiler.md "Define")
    defineServer: netlifyBuildDefines(process.env),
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
