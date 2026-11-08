import "server-only"

import { cacheLife, cacheTag } from "next/cache"

import { getIntakePayload } from "@/lib/intake/access"

// 검색 소유 확인 코드(site-settings Global)를 읽는다. 공개 화면의 모든 페이지 head 가 쓰므로 캐시한다.
// 원장이 /admin/search 에서 저장하면 저장 액션이 updateTag(siteSettingsTag)로 바로 만료시켜 다음 요청부터 반영된다.
// Global 의 read 는 막혀 있어 서버 코드가 overrideAccess 로 읽는다. 값이 없으면 빈 문자열이다.
export const siteSettingsTag = "site-settings"

export type SiteVerification = { google: string; naver: string }

async function readSiteVerification(): Promise<SiteVerification> {
  "use cache"
  cacheLife("max")
  cacheTag(siteSettingsTag)
  const payload = await getIntakePayload()
  const settings = await payload.findGlobal({
    slug: "site-settings",
    depth: 0,
    overrideAccess: true,
  })
  return {
    google: String(settings.googleVerification ?? ""),
    naver: String(settings.naverVerification ?? ""),
  }
}

/**
 * DB 를 읽지 못해도 공개 화면이 깨지지 않게 소유 확인 태그만 빼고 계속 그린다.
 * 실패는 캐시 함수 밖에서 잡으므로 빈 값이 캐시되지 않고 다음 요청에서 다시 읽는다
 */
export async function getSiteVerification(): Promise<SiteVerification> {
  try {
    return await readSiteVerification()
  } catch {
    return { google: "", naver: "" }
  }
}
