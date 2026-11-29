import type { NextConfig } from "next"

type Redirect = Awaited<
  ReturnType<NonNullable<NextConfig["redirects"]>>
>[number]

// 기존 홈페이지(Creatorlink, dodam-mind.com)의 주소 → 새 사이트 주소(PRD 확인 필요 15번, 사용자 결정 2026-11-29).
// 도메인을 새 사이트로 옮겨도 검색 결과·즐겨찾기의 옛 주소가 404 가 되지 않게 영구 이동(308)시킨다.
// 영구 이동이라 검색엔진이 검색 결과의 옛 주소를 새 주소로 바꾼다.
// 목록은 2026-11-29 기존 사이트의 사이트맵(/user-sitemap)에서 가져왔다. 홈(/)은 그대로라 뺐다.
export const legacyPaths: Record<string, string> = {
  "/INTRO": "/",
  "/의료진": "/doctors",
  "/상담진": "/counselors",
  "/진료-안내": "/guide",
  "/치료-프로그램": "/programs",
  "/내부시설": "/facilities",
  "/오시는-길": "/location",
  "/초진-접수": "/intake",
}

/** next.config.ts redirects() 에 넣는 목록. 한글 주소는 브라우저가 %EC%9D%98… 처럼 바꿔 보내므로 그 형태로 맞춘다 */
export function legacyRedirects(): Redirect[] {
  return Object.entries(legacyPaths).map(([source, destination]) => ({
    source: encodeURI(source),
    destination,
    permanent: true,
  }))
}
