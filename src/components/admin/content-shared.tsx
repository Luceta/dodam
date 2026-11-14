import type { ReactNode } from "react"

import { Button } from "@/components/site/button"
import { Photo } from "@/components/site/photo"
import type { StaticImage } from "@/lib/content/types"
import { cn } from "@/lib/utils"

// 2차 어드민 콘텐츠 관리 화면(내부시설·의료진·상담진·자주 묻는 질문)이 같이 쓰는 조각(어드민 와이어프레임 버전 8).
// 이 파일은 정적 마크업만 그린다. 저장·사진 바꾸기 동작은 화면 쪽(클라이언트 컴포넌트)이 버튼을 넘겨 붙인다(Task 024).

// 위쪽 막대: 화면 제목 + 저장 버튼. actions 를 넘기면 저장 버튼 앞에 같이 둔다(예: 자주 묻는 질문의 "+ 질문 추가")
// 동작이 붙은 화면은 save 로 저장 버튼을 직접 넘긴다(Task 024-2: SaveButton). 넘기지 않으면 정적 버튼을 그린다
function ContentHeader({
  title,
  actions,
  save = (
    <Button type="button" className="min-w-20">
      저장
    </Button>
  ),
}: {
  title: string
  actions?: ReactNode
  save?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-heading text-display-2 font-bold text-foreground">
        {title}
      </h1>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {save}
        </div>
      ) : (
        save
      )}
    </div>
  )
}

// 한 사람 줄: 왼쪽에 3:4 사진과 "사진 바꾸기", 오른쪽에 이름과 편집 칸
// photoControl 로 동작이 붙은 "사진 바꾸기"를 넘긴다(Task 024-3: photo-change.tsx). 넘기지 않으면 정적 버튼을 그린다
// removeControl 은 줄의 오른쪽 맨 위에 둔다(× 삭제 버튼, person-remove.tsx)
function PersonRow({
  headingId,
  displayName,
  photo,
  photoControl,
  removeControl,
  children,
}: {
  headingId: string
  displayName: string
  photo: StaticImage
  photoControl?: ReactNode
  removeControl?: ReactNode
  children: ReactNode
}) {
  return (
    <li className="border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0">
      {/* relative: × 를 줄의 오른쪽 맨 위에 둔다. 좁은 화면에서 사진이 위로 올라가도 같은 자리다 */}
      <div className="relative flex flex-wrap items-start gap-5">
        <div className="flex w-28 shrink-0 flex-col gap-2">
          <Photo
            image={photo}
            position="top"
            sizes="112px"
            className="aspect-3/4 w-full"
          />
          {photoControl ?? (
            <Button
              type="button"
              variant="outline"
              className="px-2"
              aria-label={`${displayName} 사진 바꾸기`}
            >
              사진 바꾸기
            </Button>
          )}
        </div>
        <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-4">
          {/* 넓은 화면에서는 이름 줄이 × 와 같은 높이라 오른쪽을 비워 겹치지 않게 한다 */}
          <h2
            id={headingId}
            className={cn(
              "text-body-lg font-bold wrap-anywhere text-foreground",
              removeControl && "pr-12",
            )}
          >
            {displayName}
          </h2>
          {children}
        </div>
        {/* × 의 누르는 영역(44px)을 이름 줄 글자 높이에 맞춰 위로 조금 올린다 */}
        {removeControl ? (
          <div className="absolute -top-2.5 right-0">{removeControl}</div>
        ) : null}
      </div>
    </li>
  )
}

export { ContentHeader, PersonRow }
