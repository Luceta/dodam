// 관리자 초진접수 목록 필터(admin-filter.ts): 주소 검색 조건 읽기, 조회 조건, 쪽 이동 주소.
import { describe, expect, it } from "vitest"

import {
  hasIntakeFilter,
  hasIntakeSearch,
  intakeFilterQuery,
  intakeFilterWhere,
  parseIntakeFilter,
  parseIntakeSearchInput,
} from "./admin-filter"
import type { PublicId } from "./types"

const hash = "a".repeat(43)
const hash4 = "b".repeat(43)
const hashBirth = "c".repeat(43)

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

  it("중복 모아 보기는 글 주소(publicId) 꼴만 받는다", () => {
    expect(parseIntakeFilter({ dup: "z9B_CgZO0nJY9EEy23wwlw" })).toEqual({
      samePhoneAs: "z9B_CgZO0nJY9EEy23wwlw",
    })
    expect(parseIntakeFilter({ dup: "1234" })).toEqual({})
  })

  it("전화번호 뒷자리·생년월일 해시를 받고, 해시 꼴이 아니면 버린다", () => {
    expect(parseIntakeFilter({ p4: hash4, bd: hashBirth })).toEqual({
      phoneLast4Hash: hash4,
      birthDateHash: hashBirth,
    })
    expect(parseIntakeFilter({ p4: "1234", bd: "900101" })).toEqual({})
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

  it("전화번호 뒷자리·생년월일 해시는 둘 다 맞는 글이다", () => {
    expect(
      intakeFilterWhere({ phoneLast4Hash: hash4, birthDateHash: hashBirth }),
    ).toEqual({
      and: [
        { phoneLast4Hash: { equals: hash4 } },
        { birthDateHash: { equals: hashBirth } },
      ],
    })
  })

  it("중복 모아 보기는 서버가 찾은 그 글의 전화번호 해시와 같은 글, 글이 없으면 아무것도 아니다", () => {
    const dup = { samePhoneAs: "z9B_CgZO0nJY9EEy23wwlw" as PublicId }
    expect(intakeFilterWhere(dup, hash)).toEqual({
      and: [{ phoneHash: { equals: hash } }],
    })
    expect(intakeFilterWhere(dup, null)).toEqual({
      and: [{ id: { equals: 0 } }],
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

  it("중복 모아 보기도 주소에 남기고 찾기 조건으로 센다", () => {
    const dup = { samePhoneAs: "z9B_CgZO0nJY9EEy23wwlw" as PublicId }
    expect(intakeFilterQuery(dup)).toBe("?dup=z9B_CgZO0nJY9EEy23wwlw")
    expect(hasIntakeSearch(dup)).toBe(true)
  })

  it("뒷자리·생년월일 해시도 주소에 남긴다", () => {
    expect(
      intakeFilterQuery({ phoneLast4Hash: hash4, birthDateHash: hashBirth }),
    ).toBe(`?p4=${hash4}&bd=${hashBirth}`)
  })

  it("조건이 있는지", () => {
    expect(hasIntakeFilter({})).toBe(false)
    expect(hasIntakeFilter({ status: "waiting" })).toBe(true)
    expect(hasIntakeSearch({ status: "waiting" })).toBe(false)
    expect(hasIntakeSearch({ birthDateHash: hashBirth })).toBe(true)
  })
})

describe("parseIntakeSearchInput", () => {
  it("전체 번호·뒷자리 4자리·생년월일을 숫자만 남겨 받는다", () => {
    expect(parseIntakeSearchInput({ phone: "010-1234-5678" })).toEqual({
      ok: true,
      phone: { kind: "full", digits: "01012345678" },
    })
    expect(parseIntakeSearchInput({ phone: " 5678 " })).toEqual({
      ok: true,
      phone: { kind: "last4", digits: "5678" },
    })
    expect(parseIntakeSearchInput({ phone: "5678", birth: "900101" })).toEqual({
      ok: true,
      phone: { kind: "last4", digits: "5678" },
      birth: "900101",
    })
    expect(parseIntakeSearchInput({ birth: "000229" })).toEqual({
      ok: true,
      birth: "000229",
    })
  })

  it("둘 다 비었거나 꼴이 틀리면 그 칸과 안내를 알려 준다", () => {
    expect(parseIntakeSearchInput({})).toEqual({
      ok: false,
      field: "phone",
      message: "전화번호나 생년월일을 입력해 주세요.",
    })
    for (const phone of ["123", "12345", "1234-5678"])
      expect(parseIntakeSearchInput({ phone })).toMatchObject({
        ok: false,
        field: "phone",
      })
    for (const birth of ["9001", "901301", "900132", "900431", "19900101"])
      expect(parseIntakeSearchInput({ birth })).toMatchObject({
        ok: false,
        field: "birth",
      })
  })
})
