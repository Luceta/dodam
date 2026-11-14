import type { AdminViewServerProps } from "payload"

import { AdminContentIntake } from "@/components/admin/content-intake"
import { loadAdminIntakeNotices } from "@/components/admin/intake-notice-data"
import { readIntakeCopy } from "@/lib/content/payload-source"
import { getDoctors } from "@/lib/content/queries"
import { listAdminIntakes } from "@/lib/intake/admin"
import { parseIntakeFilter } from "@/lib/intake/admin-filter"
import { getIntakeIsOpen } from "@/lib/intake/settings"
import { renderStamp } from "@/lib/render-stamp"
import { requireActiveStaff, StaffViewBody } from "./staff-view"

// 초진접수(PRD 17-2 초진접수 조회, 어드민 와이어프레임 #intake): 로그인 직후 첫 화면(관리자 대시보드 자리).
// 접수 상태·마감 버튼, 다음 초진 접수 일시·마감 안내문, 초진접수 공지, 접수 글 표(최신 접수가 위, 마스킹 값만, 쪽 나누기,
// 기간·처리 상태·희망 의사 필터와 전화번호 해시 검색은 주소의 검색 조건)를
// 요청마다 읽어 그린다(캐시 없음).
// 목록 보기는 열람 기록을 남기지 않는다(PRD 13-3).
const PAGE_SIZE = 20

export async function IntakeListView(props: AdminViewServerProps) {
  const { payload, user } = requireActiveStaff(props)
  const raw = props.searchParams?.page
  const requested = Number(Array.isArray(raw) ? raw[0] : raw)
  const page = Number.isInteger(requested) && requested >= 1 ? requested : 1
  const filter = parseIntakeFilter(props.searchParams)
  const [list, doctors, isOpen, notices, copy] = await Promise.all([
    listAdminIntakes(payload, page, PAGE_SIZE, filter),
    getDoctors(),
    getIntakeIsOpen(),
    loadAdminIntakeNotices(payload, user),
    // 방금 저장한 값을 봐야 하므로 캐시된 getIntakeCopy 대신 DB 에서 바로 읽는다
    readIntakeCopy(payload),
  ])
  const nextOpenAt = copy.nextOpenAt

  return (
    <StaffViewBody>
      <AdminContentIntake
        isOpen={isOpen}
        schedule={{
          nextOpenAt,
          isPast:
            nextOpenAt !== null &&
            new Date(nextOpenAt).getTime() <= renderStamp(),
          closedNotice: copy.closedNotice,
        }}
        notices={notices}
        items={list.items}
        doctors={doctors}
        currentPage={Math.min(page, list.totalPages)}
        totalPages={list.totalPages}
        totalDocs={list.totalDocs}
        filter={filter}
        detailHref={(publicId) => `/admin/intake/${publicId}`}
      />
    </StaffViewBody>
  )
}
