import type { AdminViewServerProps } from "payload"

import { AdminIntakeList } from "@/components/admin/intake-list"
import { getDoctors } from "@/lib/content/queries"
import { listAdminIntakes } from "@/lib/intake/admin"
import { getIntakeIsOpen } from "@/lib/intake/settings"
import { requireActiveStaff, StaffViewBody } from "./staff-view"

// 초진접수 조회(PRD 11-2): 로그인 직후 첫 화면(관리자 대시보드 자리). 접수 일시 순, 마스킹 값만, 쪽 나누기.
// 목록 보기는 열람 기록을 남기지 않는다(PRD 13-3).
const PAGE_SIZE = 20

export async function IntakeListView(props: AdminViewServerProps) {
  const { payload } = requireActiveStaff(props)
  const raw = props.searchParams?.page
  const requested = Number(Array.isArray(raw) ? raw[0] : raw)
  const page = Number.isInteger(requested) && requested >= 1 ? requested : 1
  const [list, doctors, isOpen] = await Promise.all([
    listAdminIntakes(payload, page, PAGE_SIZE),
    getDoctors(),
    getIntakeIsOpen(),
  ])

  return (
    <StaffViewBody>
      <AdminIntakeList
        isOpen={isOpen}
        items={list.items}
        doctors={doctors}
        currentPage={Math.min(page, list.totalPages)}
        totalPages={list.totalPages}
        detailHref={(publicId) => `/admin/intake/${publicId}`}
      />
    </StaffViewBody>
  )
}
