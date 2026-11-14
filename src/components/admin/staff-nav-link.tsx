import type { ServerProps } from "payload"

import { isActiveStaff } from "@/collections/staff-access"
import { fontVariables } from "@/lib/fonts"
import { cn } from "@/lib/utils"

import { canUseContentScreen, type ContentScreen } from "./content-roles"
import { StaffNav, type StaffNavItem } from "./staff-nav"

// 어드민 왼쪽 메뉴(admin.components.afterNavLinks). 컬렉션 메뉴는 모두 숨겨 두어서 여기서 직접 붙인다.
// 메뉴 순서는 어드민 와이어프레임 버전 8 사이드바와 같다(초진접수·내부시설·의료진·상담진·자주 묻는 질문).
// - "초진접수": 첫 화면(/admin)으로 가는 링크. 활성 계정 모두에게 보인다.
// - 내부시설·의료진·상담진·자주 묻는 질문: 그 화면을 쓸 수 있는 역할에게만 보인다(content-roles.ts, PRD 16장).
//   메뉴에서 숨겨도 각 화면이 역할을 다시 확인한다.
// - "관리자 계정": 원장에게만 보인다. 메뉴에서 숨겨도 /admin/staff 화면이 원장인지 다시 확인한다.
// 여기서는 역할에 맞는 메뉴 목록만 정하고, 모양과 현재 메뉴 표시는 staff-nav.tsx 가 맡는다.
const contentLinks: readonly (StaffNavItem & { screen: ContentScreen })[] = [
  { href: "/admin/facilities", label: "내부시설", screen: "facilities" },
  { href: "/admin/doctors", label: "의료진", screen: "doctors" },
  { href: "/admin/counselors", label: "상담진", screen: "counselors" },
  { href: "/admin/faq", label: "자주 묻는 질문", screen: "faq" },
]

export function StaffNavLink({ user }: ServerProps) {
  if (!isActiveStaff(user ?? null)) return null
  const items: StaffNavItem[] = [
    { href: "/admin", label: "초진접수" },
    ...contentLinks
      .filter(({ screen }) => canUseContentScreen(user ?? null, screen))
      .map(({ href, label }) => ({ href, label })),
    ...(user?.role === "director"
      ? [{ href: "/admin/staff", label: "관리자 계정" }]
      : []),
  ]
  // 사이트 글꼴 변수(next/font)는 관리자 <html> 에 없어서 메뉴 바깥 상자에 붙인다(staff-view.tsx 와 같은 방식)
  return <StaffNav items={items} className={cn(...fontVariables)} />
}
