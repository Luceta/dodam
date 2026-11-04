// 공지 노출 규칙(PRD 13-4): 게시일은 한국 날짜로 비교한다.
import { describe, expect, it } from "vitest"

import { isoDateTime } from "../kst"
import { isNoticeVisible, visibleNotices } from "./notices"
import type { PublishedNotice } from "./types"

const notice = (
  id: number,
  publishedAt: string,
  extra: Partial<PublishedNotice> = {},
): PublishedNotice => ({
  id,
  title: `공지 ${id}`,
  body: "",
  category: "general",
  isPinned: false,
  status: "published",
  publishedAt: isoDateTime(publishedAt),
  ...extra,
})

const kst = (value: string) => new Date(`${value.replace(" ", "T")}:00+09:00`)

describe("isNoticeVisible", () => {
  // 게시일 11-05(한국 날짜). 값은 한국 자정 = 전날 15:00Z
  const target = notice(1, "2026-11-04T15:00:00.000Z")

  it.each([
    ["2026-11-04 23:59", false], // 게시 전날
    ["2026-11-05 00:00", true], // 게시일 한국 자정부터
    ["2026-11-05 00:30", true],
    ["2026-11-06 09:00", true],
  ])("%s → %s", (time, expected) => {
    expect(isNoticeVisible(target, kst(time))).toBe(expected)
  })
})

describe("visibleNotices", () => {
  const notices = [
    notice(1, "2026-10-01T00:00:00.000Z"),
    notice(2, "2026-10-20T00:00:00.000Z"),
    notice(3, "2026-09-01T00:00:00.000Z", { isPinned: true }),
    notice(4, "2026-12-01T00:00:00.000Z"), // 미래
    notice(5, "2026-10-10T00:00:00.000Z", { category: "intake" }),
  ]

  it("같은 구분의 게시된 공지만, 고정 먼저 최신순", () => {
    expect(
      visibleNotices(notices, kst("2026-11-04 12:00"), "general").map(
        (item) => item.id,
      ),
    ).toEqual([3, 2, 1])
  })
})
