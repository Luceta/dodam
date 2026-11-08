import Link from "next/link"
import type { ServerProps } from "payload"

import { isActiveStaff } from "@/collections/staff-access"

// 어드민 왼쪽 메뉴(admin.components.afterNavLinks). 컬렉션 메뉴는 모두 숨겨 두어서 여기서 직접 붙인다.
// - "초진접수 조회": 첫 화면(/admin)으로 가는 링크. 활성 계정 모두에게 보인다.
// - "관리자 계정"·"검색 등록": 원장에게만 보인다. 메뉴에서 숨겨도 /admin/staff·/admin/search 화면이 원장인지 다시 확인한다.
export function StaffNavLink({ user }: ServerProps) {
  if (!isActiveStaff(user ?? null)) return null
  return (
    <>
      <Link href="/admin" className="nav__link">
        <span className="nav__link-label">초진접수 조회</span>
      </Link>
      {user?.role === "director" ? (
        <>
          <Link href="/admin/staff" className="nav__link">
            <span className="nav__link-label">관리자 계정</span>
          </Link>
          <Link href="/admin/search" className="nav__link">
            <span className="nav__link-label">검색 등록</span>
          </Link>
        </>
      ) : null}
    </>
  )
}
