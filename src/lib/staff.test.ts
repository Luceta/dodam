// 원장 전용 관리자 계정 화면의 삭제 규칙과 첫 계정 규칙(staff.ts).
import { describe, expect, it } from "vitest"

import { checkDeleteAccount, initialAccountFields } from "./staff"

const base = {
  actorId: 1,
  targetId: 2,
  targetRole: "manager" as const,
  targetIsActive: true,
  activeDirectorCount: 1,
}

describe("checkDeleteAccount", () => {
  it("다른 관리자는 지울 수 있다", () => {
    expect(checkDeleteAccount(base)).toBeNull()
  })

  it("본인 계정은 지울 수 없다", () => {
    expect(checkDeleteAccount({ ...base, targetId: 1 })).toBe("self")
  })

  it("활성 원장이 한 명뿐이면 그 원장은 지울 수 없다", () => {
    expect(checkDeleteAccount({ ...base, targetRole: "director" })).toBe(
      "last-director",
    )
  })

  it("활성 원장이 둘 이상이면 다른 원장을 지울 수 있다", () => {
    expect(
      checkDeleteAccount({
        ...base,
        targetRole: "director",
        activeDirectorCount: 2,
      }),
    ).toBeNull()
  })

  it("비활성 원장은 원장 수와 상관없이 지울 수 있다", () => {
    expect(
      checkDeleteAccount({
        ...base,
        targetRole: "director",
        targetIsActive: false,
      }),
    ).toBeNull()
  })
})

describe("initialAccountFields", () => {
  it("첫 계정은 활성 원장이다", () => {
    expect(initialAccountFields(0)).toEqual({
      role: "director",
      isActive: true,
    })
  })

  it("그 뒤 계정은 활성으로만 고정하고 역할은 입력값을 쓴다", () => {
    expect(initialAccountFields(3)).toEqual({ isActive: true })
  })
})
