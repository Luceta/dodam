import Link from "next/link"

import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { EmptyState } from "@/components/site/empty-state"
import { FloatingCard } from "@/components/site/floating-card"
import { ListCell, ListRow, ListTable } from "@/components/site/list-table"
import { Pagination } from "@/components/site/pagination"
import { StatusIndicator } from "@/components/site/status-indicator"
import type { StaffMember } from "@/lib/content/types"
import { doctorLabel } from "@/lib/intake/doctor-label"
import type { AdminIntakeListItem, PublicId } from "@/lib/intake/types"
import { formatKstDateTime } from "@/lib/kst"

// 1차 어드민 초진접수 조회(PRD 11-2, screen-flow 7-1). 읽기 전용 목록 + 접수 마감 스위치.
// 7-2 B안: 경로를 만들지 않고 컴포넌트만 둔다. Task 016 에서 Payload 커스텀 뷰(admin.components.views)에 넣는다.
// 주의: (payload) 레이아웃에는 globals.css 가 없어 이 Tailwind 클래스·디자인 토큰이 관리자 안에서 그대로 적용되지 않는다.
// 적용 방법은 확인 필요 41번이다. 공개 화면에서는 이 컴포넌트로 가는 링크를 두지 않는다(PRD 4장).
// 상태 변경·수정·엑셀·필터·검색은 2차, 삭제는 1차·2차 모두 없다.

const columns = [
  { key: "receivedAt", header: "접수 일시", className: "w-48" },
  { key: "title", header: "제목" },
  { key: "name", header: "이름", className: "w-20" },
  { key: "phone", header: "전화번호", className: "w-36" },
  { key: "doctor", header: "희망 의사", className: "w-48" },
  { key: "duplicate", header: "중복 의심", className: "w-24" },
  { key: "edited", header: "작성자 수정", className: "w-24" },
] as const

// 접수 마감 스위치: 현재 상태(색 점 + 글자)와 켜기/끄기 버튼 하나.
// 바꾸기 전 확인 질문은 showConfirm 으로 열린 모양만 정적으로 그린다. 질문 문구는 원문이 없다(확인 필요 30번).
// 버튼 동작·확인 후 저장·캐시 태그 만료는 Task 016(PRD 13-2).
function IntakeSwitchBox({
  isOpen,
  showConfirm = false,
}: {
  isOpen: boolean
  showConfirm?: boolean
}) {
  return (
    <SiteCard className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col gap-1">
        <h2 className="text-body font-bold text-foreground">
          접수 마감 스위치
        </h2>
        <StatusIndicator tone={isOpen ? "open" : "closed"}>
          {isOpen ? "열림" : "마감"}
        </StatusIndicator>
        <p className="text-label text-muted-foreground">
          끄면 공개 게시판에서 새 글 작성만 막힙니다.
        </p>
      </div>
      <Button type="button" variant="outline" className="md:min-w-24">
        {isOpen ? "끄기" : "켜기"}
      </Button>
      {showConfirm ? (
        <FloatingCard
          title="[바꾸기 전 확인 질문 — 확인 필요 30번]"
          titleId="admin-intake-switch-confirm"
          actions={
            <>
              <Button type="button" variant="outline">
                취소
              </Button>
              <Button type="button">확인</Button>
            </>
          }
        />
      ) : null}
    </SiteCard>
  )
}

function AdminIntakeList({
  isOpen,
  items,
  doctors,
  currentPage,
  totalPages,
  detailHref,
  showConfirm,
}: {
  isOpen: boolean
  /** 접수 일시 순으로 정렬해 넘긴다 */
  items: readonly AdminIntakeListItem[]
  doctors: readonly StaffMember[]
  currentPage: number
  totalPages: number
  /** 상세 주소. 관리자 주소가 정해지기 전(확인 필요 3번)에는 넘기지 않고, 그러면 제목을 글자로만 그린다 */
  detailHref?: (publicId: PublicId) => string
  showConfirm?: boolean
}) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-display-2 font-bold text-foreground">
        초진접수 조회
      </h1>
      <IntakeSwitchBox isOpen={isOpen} showConfirm={showConfirm} />

      {items.length === 0 ? (
        <EmptyState>[접수 글 0건 안내 문구 — 확인 필요 30번]</EmptyState>
      ) : (
        <>
          {/* 360px 에서는 행이 카드(제목 한 줄 + 다음 줄 나머지)로 바뀐다(ListTable) */}
          <ListTable caption="초진접수 목록" columns={columns}>
            {items.map((item) => (
              <ListRow
                key={item.publicId}
                className="flex flex-wrap items-center gap-x-3 md:table-row"
              >
                <ListCell className="inline-block text-label text-muted-foreground md:table-cell md:text-body md:text-foreground">
                  {formatKstDateTime(item.receivedAt)}
                </ListCell>
                <ListCell className="order-first w-full md:order-none md:w-auto">
                  {detailHref ? (
                    <Link
                      href={detailHref(item.publicId)}
                      className="flex min-h-11 items-center text-foreground transition-colors hover:text-main-hover focus-visible:ring-2 focus-visible:ring-ring active:text-main-hover"
                    >
                      {item.title}
                    </Link>
                  ) : (
                    <span className="flex min-h-11 items-center">
                      {item.title}
                    </span>
                  )}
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
                {/* 표시 글자(중복 의심·수정함)는 원문이 없어 잠정이다. 모바일 카드에서는 해당할 때만 보인다 */}
                <ListCell
                  className={
                    item.isDuplicateSuspect
                      ? "inline-block text-label md:table-cell md:text-body"
                      : "hidden text-label md:table-cell md:text-body"
                  }
                >
                  {item.isDuplicateSuspect ? (
                    <StatusIndicator tone="break">중복 의심</StatusIndicator>
                  ) : (
                    "—"
                  )}
                </ListCell>
                <ListCell
                  className={
                    item.isEditedByAuthor
                      ? "inline-block text-label md:table-cell md:text-body"
                      : "hidden text-label md:table-cell md:text-body"
                  }
                >
                  {item.isEditedByAuthor ? "수정함" : "—"}
                </ListCell>
              </ListRow>
            ))}
          </ListTable>
          <Pagination
            current={currentPage}
            total={totalPages}
            hrefFor={(page) => `?page=${page}`}
          />
        </>
      )}
    </div>
  )
}

export { AdminIntakeList }
