import Link from "next/link"

import { SiteLogo } from "@/components/site/site-logo"
import { clinicInfo } from "@/lib/dummy/clinic-info"

// 꼬리말(F001): 페이지와 같은 바탕 + 실선. SNS·자주 묻는 질문 링크는 없다.
// 값은 clinic-info 에서만 읽는다. 문구는 와이어프레임 HomeJFix 꼬리말을 따르고,
// 대표자·사업자등록번호는 확인 필요 16번이라 값이 없으면 와이어프레임의 자리 표시를 그린다.
function SiteFooter() {
  const [name, subName] = clinicInfo.clinicNames
  const tel = `tel:${clinicInfo.phone.replaceAll("-", "")}`

  return (
    <footer className="border-t border-input bg-background">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10 md:flex-row md:items-start md:justify-between md:px-6">
        <div className="flex items-center gap-3">
          <SiteLogo />
          <p className="flex flex-col leading-tight">
            <span className="font-heading text-body-lg font-bold text-foreground">
              {name}
            </span>
            <span className="text-caption text-muted-foreground">
              {subName}
            </span>
          </p>
        </div>
        <address className="flex flex-col text-label not-italic text-muted-foreground md:items-end md:text-right">
          <p className="text-body text-foreground">
            {clinicInfo.address} ·{" "}
            <Link
              href="/location"
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              오시는 길
            </Link>
          </p>
          <p>
            Tel.{" "}
            <a
              href={tel}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {clinicInfo.phone}
            </a>
            {clinicInfo.representative && clinicInfo.businessRegistrationNumber
              ? ` · 대표자 ${clinicInfo.representative} · 사업자등록번호 ${clinicInfo.businessRegistrationNumber}`
              : null}
          </p>
          <p>{clinicInfo.footerText}</p>
        </address>
      </div>
    </footer>
  )
}

export { SiteFooter }
