// 홈 도담 소식(F016)에 보일 항목 고르기. 순수 함수이고 현재 시각은 부르는 쪽이 요청 시점에 넘긴다.
// 첫 칸은 공지 1개로 고정한다: 보이는 일반 공지 중 최신, 없으면 초진 접수 공지 중 최신 [사용자 결정 2026-11-06].
// 나머지 칸은 블로그 새 글 최신순. 블로그를 못 읽으면 남은 칸을 다음 공지로 채운다.
import { isNoticeVisible, noticeShownAt } from "./notices"
import type { BlogPost } from "./blog"
import type { IsoDateTime, PublishedNotice } from "./types"

export type NewsItem = {
  kind: "공지" | "블로그"
  title: string
  href: string
  publishedAt: IsoDateTime
  external: boolean
}

const newest = <T extends { publishedAt: string }>(items: readonly T[]) =>
  items.toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt))

// 공지는 날짜가 같으면 나중에 만든 글(id 가 큰 글)을 먼저 둔다. 운영 공지 3개가 같은 게시일로 저장돼
// 첫 칸에 오래된 글이 올라가던 문제(사용자 지적 2026-12-23)를 순서 규칙으로 막는다
const newestNotices = <T extends { publishedAt: string; id: number }>(
  items: readonly T[],
) =>
  items.toSorted(
    (a, b) => b.publishedAt.localeCompare(a.publishedAt) || b.id - a.id,
  )

export function selectNewsItems(
  notices: readonly PublishedNotice[],
  posts: readonly BlogPost[],
  now: Date,
  limit = 3,
): NewsItem[] {
  // 공지 날짜는 홈페이지 작성일(고쳤으면 마지막 수정일)로 정렬·표시한다
  const visible = notices
    .filter((notice) => isNoticeVisible(notice, now))
    .map((notice) => ({ ...notice, publishedAt: noticeShownAt(notice) }))
  // 일반 공지를 먼저, 그다음 초진 접수 공지. 같은 구분 안에서는 최신순
  const noticeQueue = [
    ...newestNotices(visible.filter((notice) => notice.category === "general")),
    ...newestNotices(visible.filter((notice) => notice.category === "intake")),
  ].map((notice): NewsItem => ({
    kind: "공지",
    title: notice.title,
    href: `/notices/${notice.id}`,
    publishedAt: notice.publishedAt,
    external: false,
  }))
  const postItems = newest(posts).map((post): NewsItem => ({
    kind: "블로그",
    title: post.title,
    href: post.url,
    publishedAt: post.publishedAt,
    external: true,
  }))

  const [firstNotice, ...restNotices] = noticeQueue
  const head = firstNotice ? [firstNotice] : []
  return [...head, ...postItems, ...restNotices].slice(0, limit)
}
