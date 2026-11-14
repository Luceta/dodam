import Link from "next/link"

import { EmptyState } from "@/components/site/empty-state"
import { ListCell, ListRow, ListTable } from "@/components/site/list-table"
import { Pagination } from "@/components/site/pagination"
import { StatusIndicator } from "@/components/site/status-indicator"
import type { IsoDateTime, StaffMember } from "@/lib/content/types"
import { doctorLabel } from "@/lib/intake/doctor-label"
import {
  hasIntakeFilter,
  intakeFilterQuery,
  type IntakeFilter,
} from "@/lib/intake/admin-filter"
import type { AdminIntakeListItem, PublicId } from "@/lib/intake/types"
import { formatKstDateTime } from "@/lib/kst"

import { IntakeFilters } from "./intake-filters"
import { IntakeNoticeBox } from "./intake-notice-box"
import type { AdminIntakeNotice } from "./intake-notice-input"
import { IntakeSchedule } from "./intake-schedule"
import { IntakeSwitch } from "./intake-switch"

// 어드민 초진접수 화면(PRD 17-2 초진접수 조회, 어드민 와이어프레임 버전 8 #intake). 관리자 첫 화면(/admin)이다.
// Payload 커스텀 뷰(views/intake-list-view.tsx)가 로그인·isActive 를 확인한 뒤 그린다. 활성 직원이면 역할과 상관없이 쓴다.
// 위쪽에 접수 상태(색 점 + 글자)와 접수 마감하기·열기, 그 아래 다음 초진 접수 일시·마감 안내문 고치기(사용자 결정 2026-11-14),
// 초진접수 공지 상자, 접수 글 표(마스킹 값만, 360px 카드형)를 둔다.
// 접수 글 표는 와이어프레임 5열에 처리 상태 열을 앞에 더한다(중복 의심·작성자 수정 표시는 두지 않는다, 사용자 확정 2026-11-14).
// 접수 글 표 위에 기간·처리 상태·희망 의사 필터와 전화번호 검색을 둔다(intake-filters.tsx, PRD 17-2 2차).
// 쪽 번호는 조건을 이어 간다. 접수 글에는 수정·삭제가 없다. 엑셀 다운로드 버튼은 다운로드 화면(Task 027)과 함께 붙인다.

const columns = [
  // 처리 상태(PRD 17-2 "목록 열에 처리 상태 추가"). 상세에서 병원 답변을 쓰면 답변완료로 바뀐다
  { key: "status", header: "상태", className: "w-28" },
  { key: "receivedAt", header: "접수 일시", className: "w-48" },
  { key: "title", header: "제목" },
  { key: "name", header: "이름", className: "w-20" },
  { key: "phone", header: "전화번호", className: "w-36" },
  { key: "doctor", header: "희망 의사", className: "w-48" },
] as const

function AdminContentIntake({
  isOpen,
  schedule,
  notices,
  items,
  doctors,
  currentPage,
  totalPages,
  totalDocs,
  filter,
  detailHref,
}: {
  /** 접수 열림 여부(intake-settings.isOpen) */
  isOpen: boolean
  /** 다음 초진 접수 일시·마감 안내문(intake-settings). isPast 는 뷰가 요청 시점에 계산한다 */
  schedule: {
    nextOpenAt: IsoDateTime | null
    isPast: boolean
    closedNotice: string
  }
  /** 구분이 초진접수인 공지, 최근 게시일 순 */
  notices: readonly AdminIntakeNotice[]
  /** 최신 접수가 위로 오게 정렬해 넘긴다 */
  items: readonly AdminIntakeListItem[]
  doctors: readonly StaffMember[]
  currentPage: number
  totalPages: number
  /** 지금 조건에 맞는 글 수 */
  totalDocs: number
  /** 주소에서 읽은 목록 조건(admin-filter.ts) */
  filter: IntakeFilter
  detailHref: (publicId: PublicId) => string
}) {
  return (
    <div className="flex flex-col gap-6">
      {/* relative: 접수 마감 확인 창(IntakeSwitch)이 이 줄 아래에 떠서 뜬다 */}
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-display-2 font-bold text-foreground">
          초진접수
        </h1>
        <IntakeSwitch isOpen={isOpen} />
      </div>
      <IntakeSchedule {...schedule} />

      <IntakeNoticeBox notices={notices} />

      <section aria-labelledby="intake-items-title" className="flex flex-col">
        <h2
          id="intake-items-title"
          className="pb-3 text-body font-bold text-foreground"
        >
          접수 글
        </h2>
        <IntakeFilters
          filter={filter}
          doctors={doctors}
          totalDocs={totalDocs}
        />
        {items.length === 0 ? (
          <EmptyState>
            {hasIntakeFilter(filter)
              ? "조건에 맞는 접수 글이 없습니다."
              : "아직 접수된 초진 신청 글이 없습니다."}
          </EmptyState>
        ) : (
          <>
            {/* 360px 에서는 행이 카드(제목 한 줄 + 다음 줄 나머지)로 바뀐다(ListTable) */}
            <ListTable caption="접수 글 목록" columns={columns}>
              {items.map((item) => (
                <ListRow
                  key={item.publicId}
                  className="flex flex-wrap items-center gap-x-3 md:table-row"
                >
                  <ListCell className="inline-block whitespace-nowrap md:table-cell">
                    <StatusIndicator
                      tone={item.status === "answered" ? "open" : "break"}
                    >
                      {item.status === "answered" ? "답변완료" : "답변대기"}
                    </StatusIndicator>
                  </ListCell>
                  <ListCell className="inline-block text-label whitespace-nowrap text-muted-foreground md:table-cell md:text-body md:text-foreground">
                    {formatKstDateTime(item.receivedAt)}
                  </ListCell>
                  {/* 제목은 띄어쓰기가 없어도 칸 안에서 끊는다. 표에서는 칸이 한 글자 폭까지 줄지 않게 최소 폭을 둔다 */}
                  <ListCell className="order-first w-full md:order-none md:w-auto md:min-w-40">
                    <Link
                      href={detailHref(item.publicId)}
                      className="flex min-h-11 items-center wrap-anywhere text-foreground transition-colors hover:text-main-hover focus-visible:ring-2 focus-visible:ring-ring active:text-main-hover"
                    >
                      {item.title}
                    </Link>
                  </ListCell>
                  <ListCell className="inline-block text-label md:table-cell md:text-body">
                    {item.maskedName}
                  </ListCell>
                  <ListCell className="inline-block text-label md:table-cell md:text-body">
                    {item.maskedPhone}
                  </ListCell>
                  <ListCell className="inline-block text-label md:table-cell md:text-body">
                    {doctorLabel(doctors, item.preferredDoctor)}
                  </ListCell>
                </ListRow>
              ))}
            </ListTable>
            <Pagination
              current={currentPage}
              total={totalPages}
              hrefFor={(page) => `/admin${intakeFilterQuery(filter, page)}`}
            />
          </>
        )}
      </section>
    </div>
  )
}

export { AdminContentIntake }
