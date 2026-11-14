// 관리자 초진접수 목록 필터(admin-filter.ts): 주소 검색 조건 읽기, 조회 조건, 쪽 이동 주소.
import { describe, expect, it } from "vitest"

import {
  hasIntakeFilter,
  intakeFilterQuery,
  intakeFilterWhere,
  parseIntakeFilter,
} from "./admin-filter"

const hash = "a".repeat(43)

describe("parseIntakeFilter", () => {
  it("맞는 값만 받는다", () => {
    expect(
      parseIntakeFilter({
        from: "2026-11-01",
        to: "2026-11-14",
        status: "answered",
        doctor: "2",
        ph: hash,
      }),
    ).toEqual({
      from: "2026-11-01",
      to: "2026-11-14",
      status: "answered",
      doctor: 2,
      phoneHash: hash,
    })
  })

  it("틀린 값·빈 값은 조건 없음이다", () => {
    expect(
      parseIntakeFilter({
        from: "2026-02-30",
        to: "",
        status: "done",
        doctor: "0",
        ph: "010-1234-5678",
      }),
    ).toEqual({})
    expect(parseIntakeFilter(undefined)).toEqual({})
  })

  it("희망 의사 미지정은 none 이다", () => {
    expect(parseIntakeFilter({ doctor: "none" })).toEqual({ doctor: "none" })
  })

  it("시작이 끝보다 늦으면 바꾼다", () => {
    expect(parseIntakeFilter({ from: "2026-11-14", to: "2026-11-01" })).toEqual(
      { from: "2026-11-01", to: "2026-11-14" },
    )
  })

  it("같은 이름이 여러 번이면 첫 값을 쓴다", () => {
    expect(parseIntakeFilter({ status: ["waiting", "answered"] })).toEqual({
      status: "waiting",
    })
  })
})

describe("intakeFilterWhere", () => {
  it("조건이 없으면 undefined", () => {
    expect(intakeFilterWhere({})).toBeUndefined()
  })

  it("기간은 한국 날짜 0시부터 끝 날짜 다음 날 0시 전까지다", () => {
    expect(intakeFilterWhere({ from: "2026-11-01", to: "2026-11-14" })).toEqual(
      {
        and: [
          { receivedAt: { greater_than_equal: "2026-10-31T15:00:00.000Z" } },
          { receivedAt: { less_than: "2026-11-14T15:00:00.000Z" } },
        ],
      },
    )
  })

  it("상태·희망 의사·전화번호 해시", () => {
    expect(
      intakeFilterWhere({ status: "waiting", doctor: 3, phoneHash: hash }),
    ).toEqual({
      and: [
        { status: { equals: "waiting" } },
        { preferredDoctor: { equals: 3 } },
        { phoneHash: { equals: hash } },
      ],
    })
  })

  it("희망 의사 미지정은 값이 없는 글이다", () => {
    expect(intakeFilterWhere({ doctor: "none" })).toEqual({
      and: [{ preferredDoctor: { exists: false } }],
    })
  })
})

describe("intakeFilterQuery·hasIntakeFilter", () => {
  it("조건과 쪽 번호를 주소로 만든다", () => {
    expect(
      intakeFilterQuery(
        { from: "2026-11-01", doctor: "none", phoneHash: hash },
        2,
      ),
    ).toBe(`?from=2026-11-01&doctor=none&ph=${hash}&page=2`)
  })

  it("조건이 없고 1쪽이면 빈 문자열", () => {
    expect(intakeFilterQuery({}, 1)).toBe("")
    expect(intakeFilterQuery({}, 3)).toBe("?page=3")
  })

  it("조건이 있는지", () => {
    expect(hasIntakeFilter({})).toBe(false)
    expect(hasIntakeFilter({ status: "waiting" })).toBe(true)
  })
})
