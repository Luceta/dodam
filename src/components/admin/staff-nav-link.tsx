import type { ServerProps } from "payload"

import { fontVariables } from "@/lib/fonts"
import { cn } from "@/lib/utils"

import { StaffNav } from "./staff-nav"
import { staffNavItems } from "./staff-nav-items"

// 어드민 왼쪽 메뉴(admin.components.afterNavLinks). 컬렉션 메뉴는 모두 숨겨 두어서 여기서 직접 붙인다.
// 역할에 맞는 메뉴 목록은 staff-nav-items.ts 가 정하고, 모양과 현재 메뉴 표시는 staff-nav.tsx 가 맡는다.
export function StaffNavLink({ user }: ServerProps) {
  const items = staffNavItems(user ?? null)
  if (items.length === 0) return null
  // 사이트 글꼴 변수(next/font)는 관리자 <html> 에 없어서 메뉴 바깥 상자에 붙인다(staff-view.tsx 와 같은 방식)
  return <StaffNav items={items} className={cn(...fontVariables)} />
}
