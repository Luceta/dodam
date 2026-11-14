import type { AdminViewServerProps } from "payload"

import { AdminContentIntake } from "@/components/admin/content-intake"
import { loadAdminIntakeNotices } from "@/components/admin/intake-notice-data"
import { getDoctors } from "@/lib/content/queries"
import { listAdminIntakes } from "@/lib/intake/admin"
import { getIntakeIsOpen } from "@/lib/intake/settings"
import { requireActiveStaff, StaffViewBody } from "./staff-view"

// 초진접수(PRD 17-2 초진접수 조회, 어드민 와이어프레임 #intake): 로그인 직후 첫 화면(관리자 대시보드 자리).
// 접수 상태·마감 버튼, 초진접수 공지, 접수 글 표(접수 일시 순, 마스킹 값만, 쪽 나누기)를 요청마다 읽어 그린다(캐시 없음).
// 목록 보기는 열람 기록을 남기지 않는다(PRD 13-3).
const PAGE_SIZE = 20

export async function IntakeListView(props: AdminViewServerProps) {
  const { payload, user } = requireActiveStaff(props)
  const raw = props.searchParams?.page
  const requested = Number(Array.isArray(raw) ? raw[0] : raw)
  const page = Number.isInteger(requested) && requested >= 1 ? requested : 1
  const [list, doctors, isOpen, notices] = await Promise.all([
    listAdminIntakes(payload, page, PAGE_SIZE),
    getDoctors(),
    getIntakeIsOpen(),
    loadAdminIntakeNotices(payload, user),
  ])

  return (
    <StaffViewBody>
      <AdminContentIntake
        isOpen={isOpen}
        notices={notices}
        items={list.items}
        doctors={doctors}
        currentPage={Math.min(page, list.totalPages)}
        totalPages={list.totalPages}
        detailHref={(publicId) => `/admin/intake/${publicId}`}
      />
    </StaffViewBody>
  )
}
