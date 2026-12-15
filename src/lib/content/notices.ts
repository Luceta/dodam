// 공지를 화면에 내보낼지 정하는 규칙(PRD 13-4, F012). 순수 함수이고 현재 시각은 부르는 쪽이 요청 시점에 넘긴다.
import { isIsoDateTime, toKstDate } from "../kst"
import type { IsoDateTime, Notice, PublishedNotice } from "./types"

/** 한국 날짜. 시각을 읽지 못하면 null */
function kstDateOrNull(value: string | null | undefined) {
  if (!value) return null
  const instant = new Date(value)
  return Number.isNaN(instant.getTime()) ? null : toKstDate(instant)
}

/**
 * 게시한 뒤 실제로 고친 시각. 만든 날(createdAt)과 게시일보다 뒤 날짜(한국 날짜)에 저장됐을 때만 돌려준다.
 * 예전 사이트에서 옮겨 온 공지는 게시일이 옮긴 날보다 앞이라, 옮긴 날의 저장 기록을 수정으로 보지 않으려고
 * 만든 날과도 비교한다. 같은 날 고친 것은 수정으로 보지 않는다. 관리 화면 날짜 문구(intake-notice-input.ts)도 이 규칙을 쓴다
 */
export function editedAtOf({
  publishedAt,
  createdAt,
  updatedAt,
}: {
  publishedAt: string
  createdAt: string | null | undefined
  updatedAt: string | null | undefined
}): IsoDateTime | undefined {
  const updated = kstDateOrNull(updatedAt)
  const created = kstDateOrNull(createdAt)
  const published = kstDateOrNull(publishedAt)
  if (!updated || !created || !published) return undefined
  if (updated <= created || updated <= published) return undefined
  const iso = new Date(updatedAt!).toISOString()
  return isIsoDateTime(iso) ? iso : undefined
}

/** 홈페이지에 보이는 작성일: 고쳤으면 마지막 수정 시각, 아니면 처음 게시일(사용자 결정 2026-12-15) */
export function noticeShownAt(notice: Notice): IsoDateTime {
  return notice.editedAt ?? notice.publishedAt
}

/** 게시일(한국 날짜)이 오늘이거나 지났으면 보인다. 미래 게시일 공지는 목록에 없고 주소도 404 다 */
export function isNoticeVisible(notice: Notice, now: Date): boolean {
  return toKstDate(notice.publishedAt) <= toKstDate(now)
}

/** 고정 공지 먼저, 나머지는 화면 작성일(고쳤으면 수정일) 최신순 */
export function sortNotices<T extends Notice>(notices: readonly T[]): T[] {
  return [...notices].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1
    return noticeShownAt(b).localeCompare(noticeShownAt(a))
  })
}

/** 구분 하나의 보이는 공지를 표시 순서대로 */
export function visibleNotices(
  notices: readonly PublishedNotice[],
  now: Date,
  category: Notice["category"],
): PublishedNotice[] {
  return sortNotices(
    notices.filter(
      (notice) => notice.category === category && isNoticeVisible(notice, now),
    ),
  )
}
