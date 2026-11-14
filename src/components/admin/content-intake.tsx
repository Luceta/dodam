import { Button } from "@/components/site/button"
import { SiteCard } from "@/components/site/card"
import { floatingCardClass } from "@/components/site/floating-card"
import { FormField } from "@/components/site/form-field"
import { Input, Textarea } from "@/components/site/input"
import { ListCell, ListRow, ListTable } from "@/components/site/list-table"
import { StatusIndicator } from "@/components/site/status-indicator"
import type { StaffMember } from "@/lib/content/types"
import { doctorLabel } from "@/lib/intake/doctor-label"
import type { AdminIntakeListItem } from "@/lib/intake/types"
import { formatKstDateTime, getKstMonthDay } from "@/lib/kst"
import { cn } from "@/lib/utils"

import type { AdminIntakeNotice } from "./content-dummy"

// 2차 어드민 초진접수 화면(Task 021, 어드민 와이어프레임 버전 8 #intake·#notices). 정적 마크업이다.
// 위쪽에 접수 상태(색 점 + 글자)와 "접수 마감하기", 초진접수 공지 상자, 접수 글 표를 그린다.
// 운영 중인 1차 화면(intake-list.tsx)은 건드리지 않고, 표 모양(마스킹, 360px 카드형)만 맞춘다.
// 접수 글에는 삭제가 없다. 마감·공지 쓰기·고치기·삭제 동작과 데이터 조회는 Phase 6 에서 붙인다.
const NOTICE_DIALOG_ID = "intake-notice-dialog"

const columns = [
  { key: "receivedAt", header: "접수 일시", className: "w-48" },
  { key: "title", header: "제목" },
  { key: "name", header: "이름", className: "w-20" },
  { key: "phone", header: "전화번호", className: "w-36" },
  { key: "doctor", header: "희망 의사", className: "w-48" },
] as const

function AdminContentIntake({
  items,
  doctors,
  notices,
  isOpen = true,
}: {
  /** 접수 일시 순으로 정렬해 넘긴다 */
  items: readonly AdminIntakeListItem[]
  doctors: readonly StaffMember[]
  notices: readonly AdminIntakeNotice[]
  /** 접수 열림 여부. 1차 마감 스위치와 같은 값이다 */
  isOpen?: boolean
}) {
  return (
    <div className="flex flex-col gap-6">
      {/* 마감 상태 문구는 와이어프레임에 없어 PRD 의 "접수 열기·마감" 표현을 따른다 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-display-2 font-bold text-foreground">
          초진접수
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <StatusIndicator tone={isOpen ? "open" : "closed"}>
            {isOpen ? "접수 열림" : "접수 마감"}
          </StatusIndicator>
          <Button type="button" variant="outline">
            {isOpen ? "접수 마감하기" : "접수 열기"}
          </Button>
        </div>
      </div>

      <SiteCard className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="intake-notices-title"
            className="text-body font-bold text-foreground"
          >
            초진접수 공지
          </h2>
          <Button type="button" aria-haspopup="dialog" aria-expanded={false}>
            + 공지 쓰기
          </Button>
        </div>
        <ul aria-labelledby="intake-notices-title" className="flex flex-col">
          {notices.map((notice) => {
            const { month, day } = getKstMonthDay(notice.publishedAt)
            return (
              <li
                key={notice.id}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border py-3 last:border-b-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-[1_1_12rem] flex-col">
                  <span className="text-body wrap-anywhere text-foreground">
                    {notice.title}
                  </span>
                  <time
                    dateTime={notice.publishedAt}
                    className="text-caption text-muted-foreground"
                  >
                    {month}/{String(day).padStart(2, "0")}
                  </time>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    aria-haspopup="dialog"
                    aria-expanded={false}
                    aria-label={`${notice.title} 고치기`}
                  >
                    고치기
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="px-2 text-muted-foreground"
                    aria-label={`${notice.title} 삭제`}
                  >
                    삭제
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      </SiteCard>

      <section aria-labelledby="intake-items-title" className="flex flex-col">
        <h2
          id="intake-items-title"
          className="pb-3 text-body font-bold text-foreground"
        >
          접수 글
        </h2>
        {/* 360px 에서는 행이 카드(제목 한 줄 + 다음 줄 나머지)로 바뀐다(ListTable, 1차 목록과 같은 모양) */}
        <ListTable caption="접수 글 목록" columns={columns}>
          {items.map((item) => (
            <ListRow
              key={item.publicId}
              className="flex flex-wrap items-center gap-x-3 md:table-row"
            >
              <ListCell className="inline-block text-label whitespace-nowrap text-muted-foreground md:table-cell md:text-body md:text-foreground">
                {formatKstDateTime(item.receivedAt)}
              </ListCell>
              <ListCell className="order-first w-full md:order-none md:w-auto md:min-w-40">
                <span className="flex min-h-11 items-center wrap-anywhere">
                  {item.title}
                </span>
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
      </section>
    </div>
  )
}

// "+ 공지 쓰기"를 눌렀을 때 뜨는 창의 열린 상태(와이어프레임 #notices): 위쪽 막대에 제목과 취소·올리기, 아래에 제목·내용 두 칸
function AdminIntakeNoticeDialog({
  title,
  body,
}: {
  title?: string
  body?: string
}) {
  return (
    <section
      id={NOTICE_DIALOG_ID}
      role="dialog"
      aria-labelledby={`${NOTICE_DIALOG_ID}-title`}
      className={cn("w-full", floatingCardClass, "max-w-xl")}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h2
          id={`${NOTICE_DIALOG_ID}-title`}
          className="text-body font-bold text-foreground"
        >
          초진접수 › 공지 쓰기
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline">
            취소
          </Button>
          <Button type="button">올리기</Button>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-4">
        <FormField id="intake-notice-title" label="제목">
          <Input
            id="intake-notice-title"
            name="title"
            defaultValue={title}
            autoComplete="off"
          />
        </FormField>
        <FormField id="intake-notice-body" label="내용">
          <Textarea id="intake-notice-body" name="body" defaultValue={body} />
        </FormField>
      </div>
    </section>
  )
}

export { AdminContentIntake, AdminIntakeNoticeDialog }
