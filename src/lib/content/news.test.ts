// 홈 도담 소식(F016): 첫 칸은 공지 1개 고정, 나머지는 블로그 최신순.
import { describe, expect, it } from "vitest"

import { isoDateTime } from "../kst"
import type { BlogPost } from "./blog"
import { selectNewsItems } from "./news"
import type { PublishedNotice } from "./types"

const notice = (
  id: number,
  publishedAt: string,
  category: PublishedNotice["category"] = "general",
): PublishedNotice => ({
  id,
  title: `공지 ${id}`,
  body: "",
  category,
  isPinned: false,
  status: "published",
  publishedAt: isoDateTime(publishedAt),
})

const post = (n: number, publishedAt: string): BlogPost => ({
  title: `블로그 ${n}`,
  url: `https://blog.example.test/${n}`,
  publishedAt: isoDateTime(publishedAt),
})

const now = new Date("2026-11-06T03:00:00.000Z")
const posts = [
  post(1, "2026-10-01T00:00:00.000Z"),
  post(2, "2026-11-01T00:00:00.000Z"),
  post(3, "2026-10-20T00:00:00.000Z"),
]
const titles = (items: { title: string }[]) => items.map((item) => item.title)

describe("selectNewsItems", () => {
  it("블로그가 더 최근이어도 첫 칸은 공지, 나머지 두 칸은 블로그 최신순", () => {
    const items = selectNewsItems(
      [notice(1, "2025-01-01T00:00:00.000Z")],
      posts,
      now,
    )
    expect(titles(items)).toEqual(["공지 1", "블로그 2", "블로그 3"])
    expect(items[0]).toMatchObject({
      kind: "공지",
      href: "/notices/1",
      external: false,
    })
  })

  it("일반 공지가 있으면 초진 접수 공지보다 일반 공지를 쓴다", () => {
    const items = selectNewsItems(
      [
        notice(1, "2026-11-05T00:00:00.000Z", "intake"),
        notice(2, "2026-01-01T00:00:00.000Z", "general"),
      ],
      posts,
      now,
    )
    expect(items[0].title).toBe("공지 2")
  })

  it("일반 공지가 없으면 초진 접수 공지 중 최신을 쓴다", () => {
    const items = selectNewsItems(
      [
        notice(1, "2025-09-30T15:00:00.000Z", "intake"),
        notice(2, "2026-09-19T15:00:00.000Z", "intake"),
      ],
      posts,
      now,
    )
    expect(items[0].title).toBe("공지 2")
  })

  it("게시일이 같으면 나중에 만든 공지(id 가 큰 글)를 쓴다", () => {
    // 운영 공지 3개가 같은 게시일로 저장돼 오래된 글이 첫 칸에 올라가던 경우(2026-12-23)
    const same = "2026-10-15T13:00:28.933Z"
    const items = selectNewsItems(
      [
        notice(1, same, "intake"),
        notice(3, same, "intake"),
        notice(2, same, "intake"),
      ],
      posts,
      now,
    )
    expect(items[0].title).toBe("공지 3")
  })

  it("게시일이 아직 안 된 공지는 쓰지 않는다", () => {
    const items = selectNewsItems(
      [notice(1, "2026-12-01T00:00:00.000Z")],
      posts,
      now,
    )
    expect(titles(items)).toEqual(["블로그 2", "블로그 3", "블로그 1"])
  })

  it("블로그를 못 읽으면 남은 칸을 다음 공지로 채운다", () => {
    const items = selectNewsItems(
      [
        notice(1, "2026-01-01T00:00:00.000Z"),
        notice(2, "2026-02-01T00:00:00.000Z"),
      ],
      [],
      now,
    )
    expect(titles(items)).toEqual(["공지 2", "공지 1"])
  })

  it("둘 다 없으면 빈 목록", () => {
    expect(selectNewsItems([], [], now)).toEqual([])
  })
})
