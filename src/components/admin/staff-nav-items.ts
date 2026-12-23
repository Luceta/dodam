import type { PayloadRequest } from "payload"

import {
  canManageStaffAccounts,
  isActiveStaff,
} from "@/collections/staff-access"

import { canUseContentScreen, type ContentScreen } from "./content-roles"
import type { StaffNavItem } from "./staff-nav"

// 어드민 왼쪽 메뉴에 보일 항목(PRD 16장, 어드민 와이어프레임 버전 8 사이드바 순서). 메뉴 모양은 staff-nav.tsx 가 맡는다.
// - "초진접수": 첫 화면(/admin)으로 가는 링크. 활성 계정 모두에게 보인다.
// - "공지사항": 일반 공지 쓰기(/admin/notices, 사용자 요청 2026-12-23). 초진접수 공지처럼 활성 계정 모두에게 보인다.
// - 내부시설·의료진·상담진·치료 프로그램·자주 묻는 질문: 그 화면을 쓸 수 있는 역할에게만 보인다(content-roles.ts).
//   치료 프로그램은 와이어프레임 이후에 더했다(사용자 요청 2026-11-15). 사람 화면 다음, 자주 묻는 질문 앞에 둔다.
//   홈 첫 화면도 와이어프레임 이후에 더했다(사용자 요청 2026-12-15). 공개 홈페이지의 맨 위 영역이라 콘텐츠 메뉴 맨 앞에 둔다.
//   홈 사진 캐러셀도 이 화면 아래쪽에서 고친다(사용자 결정 2026-12-15: 따로 메뉴를 두지 않는다).
// - "관리자 계정": 원장에게만 보인다.
// 메뉴에서 숨겨도 각 화면이 역할을 다시 확인한다. 역할별 결과는 collections/role-matrix.test.ts 가 본다.
const contentLinks: readonly (StaffNavItem & { screen: ContentScreen })[] = [
  { href: "/admin/home", label: "홈 첫 화면", screen: "home" },
  // 진료시간도 와이어프레임 이후에 더했다(사용자 요청 2026-12-15). 홈 다음, 내부시설 앞에 둔다
  { href: "/admin/hours", label: "진료시간", screen: "hours" },
  { href: "/admin/facilities", label: "내부시설", screen: "facilities" },
  { href: "/admin/doctors", label: "의료진", screen: "doctors" },
  { href: "/admin/counselors", label: "상담진", screen: "counselors" },
  { href: "/admin/programs", label: "치료 프로그램", screen: "programs" },
  { href: "/admin/faq", label: "자주 묻는 질문", screen: "faq" },
]

export function staffNavItems(user: PayloadRequest["user"]): StaffNavItem[] {
  if (!isActiveStaff(user)) return []
  return [
    { href: "/admin", label: "초진접수" },
    { href: "/admin/notices", label: "공지사항" },
    ...contentLinks
      .filter(({ screen }) => canUseContentScreen(user, screen))
      .map(({ href, label }) => ({ href, label })),
    ...(canManageStaffAccounts(user)
      ? [{ href: "/admin/staff", label: "관리자 계정" }]
      : []),
  ]
}
