import type { MetadataRoute } from "next";

import {
  getRequestHost,
  getSiteUrl,
  isIndexableDeployment,
  isVercelAppHost,
} from "@/lib/site";

// robots.txt(PRD F015). 요청 Host 로 만들어 도메인을 붙이면 다시 배포하지 않고 그 주소를 쓴다.
// - 병원 도메인: 전체 허용. 관리자(/admin)·API(/api)·개발용 화면(/dev, /theme-preview)만 막는다
// - *.vercel.app 주소, Vercel 미리보기·개발 배포: 전체 차단. 병원 도메인만 검색에 나오게 한다(사용자 결정)
//   vercel.app 은 next.config.ts 에서 X-Robots-Tag: noindex 도 붙인다
// 초진 접수 글쓰기·글 보기는 여기서 막지 않는다. 막으면 검색엔진이 페이지의 noindex 를 읽지 못한다
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = await getRequestHost();
  if (!isIndexableDeployment || isVercelAppHost(host)) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/dev", "/theme-preview"],
    },
    sitemap: `${await getSiteUrl()}/sitemap.xml`,
  };
}
