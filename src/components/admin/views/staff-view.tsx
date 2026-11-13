import { DefaultTemplate } from "@payloadcms/next/templates"
import { redirect } from "next/navigation"
import type { AdminViewServerProps } from "payload"
import type { ReactNode } from "react"

import { isActiveStaff } from "@/collections/staff-access"
import { RefreshWhenRemembered } from "@/components/site/refresh-when-remembered"
import { renderStamp } from "@/lib/render-stamp"
import { fontVariables } from "@/lib/fonts"
import { cn } from "@/lib/utils"

import "../admin.css"

// 1차 어드민 커스텀 뷰의 공통 틀(PRD 13-3). admin.components.views 에는 권한 속성이 없어,
// 각 뷰가 서버에서 로그인·isActive 를 직접 검사한다(주소를 직접 입력해도 막힌다). 데이터는 캐시하지 않는다.
export function requireActiveStaff(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!isActiveStaff(req.user)) redirect("/admin/login")
  return { payload: req.payload, user: req.user! }
}

export function StaffViewBody({ children }: { children: ReactNode }) {
  return (
    // 사이트 글꼴 변수(next/font)는 관리자 <html> 에 없어서 이 바깥 상자에 붙인다
    <div className={cn("dodam-admin min-h-full", ...fontVariables)}>
      <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6 md:py-10">
        {/* 브라우저가 기억한 관리자 화면(next.config.ts 의 staleTimes)은 보여 주지 않고 새로 받은 뒤 보여 준다 */}
        <RefreshWhenRemembered id="admin" stamp={renderStamp()} hideUntilFresh>
          {children}
        </RefreshWhenRemembered>
      </div>
    </div>
  )
}

// 대시보드 자리는 Payload 가 기본 틀로 감싸 주지만, 따로 만든 경로(/intake/:id)는 틀 없이 그려져서 직접 감싼다
export function StaffViewTemplate({
  props,
  children,
}: {
  props: AdminViewServerProps
  children: ReactNode
}) {
  const { req, permissions, visibleEntities, locale } = props.initPageResult
  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={props.params}
      payload={req.payload}
      permissions={permissions}
      searchParams={props.searchParams}
      user={req.user ?? undefined}
      visibleEntities={visibleEntities}
    >
      <StaffViewBody>{children}</StaffViewBody>
    </DefaultTemplate>
  )
}
