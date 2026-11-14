import Link from "next/link"
import type { ServerProps } from "payload"

import { isActiveStaff } from "@/collections/staff-access"

// 어드민 왼쪽 메뉴(admin.components.afterNavLinks). 컬렉션 메뉴는 모두 숨겨 두어서 여기서 직접 붙인다.
// - "초진접수 조회": 첫 화면(/admin)으로 가는 링크. 활성 계정 모두에게 보인다.
// - 2차 화면 링크(초진접수 2차 화면·내부시설·의료진·상담진·자주 묻는 질문): 더미 데이터로 화면 모양만 있다(ROADMAP Task 020·021).
// - "관리자 계정": 원장에게만 보인다. 메뉴에서 숨겨도 /admin/staff 화면이 원장인지 다시 확인한다.
const contentLinks = [
  { href: "/admin/intake-next", label: "초진접수 (2차 화면)" },
  { href: "/admin/facilities", label: "내부시설" },
  { href: "/admin/doctors", label: "의료진" },
  { href: "/admin/counselors", label: "상담진" },
  { href: "/admin/faq", label: "자주 묻는 질문" },
] as const

export function StaffNavLink({ user }: ServerProps) {
  if (!isActiveStaff(user ?? null)) return null
  return (
    <>
      <Link href="/admin" className="nav__link">
        <span className="nav__link-label">초진접수 조회</span>
      </Link>
      {contentLinks.map(({ href, label }) => (
        <Link key={href} href={href} className="nav__link">
          <span className="nav__link-label">{label}</span>
        </Link>
      ))}
      {user?.role === "director" ? (
        <Link href="/admin/staff" className="nav__link">
          <span className="nav__link-label">관리자 계정</span>
        </Link>
      ) : null}
    </>
  )
}
