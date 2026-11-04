// 공지를 화면에 내보낼지 정하는 규칙(PRD 13-4, F012). 순수 함수이고 현재 시각은 부르는 쪽이 요청 시점에 넘긴다.
import { toKstDate } from "../kst"
import type { Notice, PublishedNotice } from "./types"

/** 게시일(한국 날짜)이 오늘이거나 지났으면 보인다. 미래 게시일 공지는 목록에 없고 주소도 404 다 */
export function isNoticeVisible(notice: Notice, now: Date): boolean {
  return toKstDate(notice.publishedAt) <= toKstDate(now)
}

/** 고정 공지 먼저, 나머지는 최신순 */
export function sortNotices<T extends Notice>(notices: readonly T[]): T[] {
  return [...notices].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1
    return b.publishedAt.localeCompare(a.publishedAt)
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
