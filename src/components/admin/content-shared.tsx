import type { ReactNode } from "react"

import { Button } from "@/components/site/button"
import { Photo } from "@/components/site/photo"
import type { StaticImage } from "@/lib/content/types"

// 2차 어드민 콘텐츠 관리 화면(내부시설·의료진·상담진·자주 묻는 질문)이 같이 쓰는 조각(어드민 와이어프레임 버전 8).
// 모두 정적 마크업이다. 저장·사진 바꾸기 동작은 Task 024 에서 붙인다.

// 위쪽 막대: 화면 제목 + 저장 버튼. actions 를 넘기면 저장 버튼 앞에 같이 둔다(예: 자주 묻는 질문의 "+ 질문 추가")
function ContentHeader({
  title,
  actions,
}: {
  title: string
  actions?: ReactNode
}) {
  const save = (
    <Button type="button" className="min-w-20">
      저장
    </Button>
  )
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
function PersonRow({
  headingId,
  displayName,
  photo,
  children,
}: {
  headingId: string
  displayName: string
  photo: StaticImage
  children: ReactNode
}) {
  return (
    <li className="flex flex-wrap items-start gap-5 border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0">
      <div className="flex w-28 shrink-0 flex-col gap-2">
        <Photo
          image={photo}
          position="top"
          sizes="112px"
          className="aspect-3/4 w-full"
        />
        <Button
          type="button"
          variant="outline"
          className="px-2"
          aria-label={`${displayName} 사진 바꾸기`}
        >
          사진 바꾸기
        </Button>
      </div>
      <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-4">
        <h2 id={headingId} className="text-body-lg font-bold text-foreground">
          {displayName}
        </h2>
        {children}
      </div>
    </li>
  )
}

export { ContentHeader, PersonRow }
