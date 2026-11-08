import { redirect } from "next/navigation"
import type { AdminViewServerProps } from "payload"

import { SiteSearch } from "@/components/admin/site-search"
import { getAbsoluteUrl } from "@/lib/site"
import { requireActiveStaff, StaffViewTemplate } from "./staff-view"

// 원장 전용 검색 등록 화면: /admin/search(구글·네이버 소유 확인 코드). 원장이 아니면 첫 화면으로 보낸다.
// 저장된 값은 캐시를 거치지 않고 DB 에서 바로 읽는다(저장 직후 화면과 맞게).
export async function SiteSearchView(props: AdminViewServerProps) {
  const { payload, user } = requireActiveStaff(props)
  if (user.role !== "director") redirect("/admin")

  const [settings, sitemapUrl] = await Promise.all([
    payload.findGlobal({
      slug: "site-settings",
      depth: 0,
      overrideAccess: true,
    }),
    getAbsoluteUrl("/sitemap.xml"),
  ])

  return (
    <StaffViewTemplate props={props}>
      <SiteSearch
        initial={{
          google: String(settings.googleVerification ?? ""),
          naver: String(settings.naverVerification ?? ""),
        }}
        sitemapUrl={sitemapUrl}
      />
    </StaffViewTemplate>
  )
}
