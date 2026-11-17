import type { MetadataRoute } from "next";

import { isPlatformDefaultHost } from "@/lib/deploy-platform";
import { getRequestHost, getSiteUrl, isIndexableDeployment } from "@/lib/site";

// robots.txt(PRD F015). 요청 Host 로 만들어 도메인을 붙이면 다시 배포하지 않고 그 주소를 쓴다.
// - 병원 도메인: 전체 허용. 관리자(/admin)·API(/api)·개발용 화면(/dev)만 막는다
// - 플랫폼 기본 주소(*.vercel.app, *.netlify.app — Netlify 배포 미리보기 포함), Vercel·Netlify 미리보기·개발 배포:
//   전체 차단. 병원 도메인만 검색에 나오게 한다(사용자 결정, src/lib/deploy-platform.ts)
//   두 주소에는 next.config.ts 에서 X-Robots-Tag: noindex 도 붙인다
// 초진 접수 글쓰기·글 보기는 여기서 막지 않는다. 막으면 검색엔진이 페이지의 noindex 를 읽지 못한다
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = await getRequestHost();
  if (!isIndexableDeployment || isPlatformDefaultHost(host)) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/dev"],
    },
    sitemap: `${await getSiteUrl()}/sitemap.xml`,
  };
}
