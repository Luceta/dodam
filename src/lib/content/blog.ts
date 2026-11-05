// 네이버 블로그 RSS 의 새 글(홈 도담 소식, F016). 썸네일은 쓰지 않는다(확인 필요 31번).
// RSS 2.0 의 item(title·link·pubDate)만 읽으므로 XML 라이브러리 없이 정규식으로 꺼낸다.
// 실패하면(응답 오류·시간 초과·형식 오류) 빈 배열을 돌려 블로그 항목만 숨긴다(PRD F016).
// 콘텐츠 코드 데이터와 달리 외부 데이터라 1시간 단위로 다시 받는다.
import { cacheLife, cacheTag } from "next/cache"

import { isoDateTime } from "../kst"
import { blogRssTag } from "./tags"
import type { IsoDateTime } from "./types"

export type BlogPost = {
  title: string
  url: string
  publishedAt: IsoDateTime
}

const FETCH_TIMEOUT_MS = 5000

function textOf(item: string, tag: string): string | undefined {
  const match = new RegExp(
    `<${tag}>\\s*(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([\\s\\S]*?))\\s*</${tag}>`,
  ).exec(item)
  const value = (match?.[1] ?? match?.[2])?.trim()
  return value || undefined
}

/** RSS 본문에서 글 목록을 꺼낸다. 필드가 빠진 항목은 건너뛴다 */
export function parseBlogRss(xml: string): BlogPost[] {
  const posts: BlogPost[] = []
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = textOf(item, "title")
    const link = textOf(item, "link")
    const date = new Date(textOf(item, "pubDate") ?? "")
    if (!title || !link || Number.isNaN(date.getTime())) continue
    // 추적용 쿼리(fromRss, trackingCode)는 떼고 글 주소만 쓴다
    const url = new URL(link)
    url.search = ""
    posts.push({
      title,
      url: url.toString(),
      publishedAt: isoDateTime(date.toISOString()),
    })
  }
  return posts
}

export async function getBlogPosts(rssUrl: string): Promise<BlogPost[]> {
  "use cache"
  // 새 글은 5분 안팎에 반영한다(사용자 결정 2026-11-06, 이전 "hours" 는 1시간).
  // 5분이 지난 뒤 첫 방문은 저장해 둔 목록을 바로 보여 주고 뒤에서 다시 읽는다. 하루 동안 아무도 읽지 않으면 버린다.
  cacheLife({ stale: 300, revalidate: 300, expire: 86400 })
  cacheTag(blogRssTag)
  if (!rssUrl) return []
  try {
    const response = await fetch(rssUrl, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })
    if (!response.ok) return []
    return parseBlogRss(await response.text())
  } catch {
    return []
  }
}
