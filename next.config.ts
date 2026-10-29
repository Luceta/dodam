import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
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
      { source: "/admin", headers: clientHints },
      { source: "/admin/:path*", headers: clientHints },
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
