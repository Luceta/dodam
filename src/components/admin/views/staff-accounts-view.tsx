import { redirect } from "next/navigation"
import type { AdminViewServerProps } from "payload"

import { canManageStaffAccounts } from "@/collections/staff-access"
import {
  StaffAccounts,
  type StaffAccountRow,
} from "@/components/admin/staff-accounts"
import { staffRoles, type StaffRole } from "@/lib/staff"
import { requireActiveStaff, StaffViewTemplate } from "./staff-view"

// 원장 전용 관리자 계정 화면: /admin/staff (사용자 결정 2026-11-07). 원장이 아니면 첫 화면으로 보낸다.
// 목록에는 이름·이메일·역할·활성 여부만 담는다(비밀번호 해시·세션은 읽지 않는다).
export async function StaffAccountsView(props: AdminViewServerProps) {
  const { payload, user } = requireActiveStaff(props)
  if (!canManageStaffAccounts(user)) redirect("/admin")

  const { docs } = await payload.find({
    collection: "users",
    overrideAccess: true,
    depth: 0,
    limit: 200,
    sort: "createdAt",
    select: { name: true, email: true, role: true, isActive: true },
  })
  const accounts: StaffAccountRow[] = docs.map((doc) => ({
    id: Number(doc.id),
    name: String(doc.name ?? ""),
    email: String(doc.email ?? ""),
    role: staffRoles.includes(doc.role as StaffRole)
      ? (doc.role as StaffRole)
      : "staff",
    isActive: doc.isActive !== false,
  }))

  return (
    <StaffViewTemplate props={props}>
      <StaffAccounts accounts={accounts} currentUserId={Number(user.id)} />
    </StaffViewTemplate>
  )
}
