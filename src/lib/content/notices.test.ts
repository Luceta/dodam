// 공지 노출 규칙(PRD 13-4): 게시일은 한국 날짜로 비교한다.
import { describe, expect, it } from "vitest"

import { isoDateTime } from "../kst"
import {
  boardPinnedNotices,
  editedAtOf,
  isNoticeVisible,
  noticeShownAt,
  visibleNotices,
} from "./notices"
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

describe("공지 작성일 표시(마지막 수정일)", () => {
  const imported = "2026-11-14T03:22:16.310Z" // 예전 사이트에서 옮겨 온 시각

  it("만든 날·게시일보다 뒤 날짜에 고쳤으면 수정 시각을 돌려준다", () => {
    expect(
      editedAtOf({
        publishedAt: "2025-09-30T15:00:00.000Z",
        createdAt: imported,
        updatedAt: "2026-11-16T07:40:58.221Z",
      }),
    ).toBe("2026-11-16T07:40:58.221Z")
  })

  it("옮겨 온 날 같은 날에 고쳤거나 고친 적이 없으면 없다", () => {
    expect(
      editedAtOf({
        publishedAt: "2026-09-19T15:00:00.000Z",
        createdAt: imported,
        updatedAt: "2026-11-14T04:04:09.121Z",
      }),
    ).toBeUndefined()
    expect(
      editedAtOf({
        publishedAt: "2026-09-19T15:00:00.000Z",
        createdAt: null,
        updatedAt: null,
      }),
    ).toBeUndefined()
  })

  it("화면 작성일은 고쳤으면 수정 시각, 아니면 게시일", () => {
    const edited = notice(1, "2025-09-30T15:00:00.000Z", {
      editedAt: isoDateTime("2026-11-16T07:40:58.221Z"),
    })
    expect(noticeShownAt(edited)).toBe("2026-11-16T07:40:58.221Z")
    expect(noticeShownAt(notice(2, "2025-09-30T15:00:00.000Z"))).toBe(
      "2025-09-30T15:00:00.000Z",
    )
  })

  it("목록은 화면 작성일(고친 날) 기준 최신순이다", () => {
    const older = notice(1, "2025-09-30T15:00:00.000Z", {
      editedAt: isoDateTime("2026-12-01T00:00:00.000Z"),
    })
    const newer = notice(2, "2026-09-19T15:00:00.000Z")
    expect(
      visibleNotices(
        [newer, older],
        new Date("2026-12-15T00:00:00Z"),
        "general",
      ).map((item) => item.id),
    ).toEqual([1, 2])
  })

  it("작성일이 같은 고정 공지는 나중에 만든 글(id 가 큰 글)이 먼저다", () => {
    const same = "2026-12-15T13:00:28.933Z"
    expect(
      visibleNotices(
        [1, 3, 2].map((id) => notice(id, same, { isPinned: true })),
        new Date("2026-12-23T00:00:00Z"),
        "general",
      ).map((item) => item.id),
    ).toEqual([3, 2, 1])
  })
})

describe("초진 접수 게시판 위 고정 줄", () => {
  const now = new Date("2026-12-23T00:00:00Z")

  it("일반 공지 최근 3개를 먼저, 그 아래 초진 접수 고정 공지", () => {
    const notices = [
      notice(1, "2026-09-01T00:00:00.000Z"),
      notice(2, "2026-10-01T00:00:00.000Z"),
      notice(3, "2026-11-01T00:00:00.000Z"),
      notice(4, "2026-12-01T00:00:00.000Z"),
      notice(5, "2026-08-01T00:00:00.000Z", {
        category: "intake",
        isPinned: true,
      }),
      notice(6, "2026-08-02T00:00:00.000Z", { category: "intake" }),
    ]
    expect(boardPinnedNotices(notices, now).map((item) => item.id)).toEqual([
      4, 3, 2, 5,
    ])
  })

  it("게시일이 아직 안 된 일반 공지는 빼고 센다", () => {
    const notices = [
      notice(1, "2026-12-01T00:00:00.000Z"),
      notice(2, "2027-01-05T00:00:00.000Z"),
    ]
    expect(boardPinnedNotices(notices, now).map((item) => item.id)).toEqual([1])
  })
})
