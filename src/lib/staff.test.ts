// 원장 전용 관리자 계정 화면의 삭제·역할 바꾸기·임시 비밀번호 규칙과 첫 계정 규칙(staff.ts).
import { describe, expect, it } from "vitest"

import {
  checkDeleteAccount,
  checkRoleChange,
  checkTemporaryPassword,
  initialAccountFields,
  STAFF_PASSWORD_MIN_LENGTH,
  wouldRemoveLastDirector,
} from "./staff"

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

describe("wouldRemoveLastDirector", () => {
  it("활성 원장 한 명이 원장이 아니게 되면 0명이 된다", () => {
    expect(
      wouldRemoveLastDirector({
        wasActiveDirector: true,
        staysActiveDirector: false,
        activeDirectorCount: 1,
      }),
    ).toBe(true)
  })

  it("활성 원장이 둘이면 한 명이 빠져도 된다", () => {
    expect(
      wouldRemoveLastDirector({
        wasActiveDirector: true,
        staysActiveDirector: false,
        activeDirectorCount: 2,
      }),
    ).toBe(false)
  })

  it("원장으로 남거나 원래 원장이 아니면 원장 수와 상관없다", () => {
    expect(
      wouldRemoveLastDirector({
        wasActiveDirector: true,
        staysActiveDirector: true,
        activeDirectorCount: 1,
      }),
    ).toBe(false)
    expect(
      wouldRemoveLastDirector({
        wasActiveDirector: false,
        staysActiveDirector: false,
        activeDirectorCount: 0,
      }),
    ).toBe(false)
  })
})

describe("checkRoleChange", () => {
  const role = {
    actorId: 1,
    targetId: 2,
    fromRole: "manager" as const,
    toRole: "director",
    targetIsActive: true,
    activeDirectorCount: 1,
  }

  it("다른 관리자를 원장으로 바꿀 수 있다", () => {
    expect(checkRoleChange(role)).toBeNull()
  })

  it("직원 역할인 기존 계정은 관리자로 바꿀 수 있다", () => {
    expect(
      checkRoleChange({ ...role, fromRole: "staff", toRole: "manager" }),
    ).toBeNull()
  })

  it("직원으로도 바꿀 수 있다", () => {
    expect(checkRoleChange({ ...role, toRole: "staff" })).toBeNull()
  })

  it("없는 역할로는 바꿀 수 없다", () => {
    expect(checkRoleChange({ ...role, toRole: "admin" })).toBe("invalid-role")
  })

  it("본인 역할은 바꿀 수 없다", () => {
    expect(checkRoleChange({ ...role, targetId: 1 })).toBe("self")
  })

  it("활성 원장이 한 명뿐이면 그 원장을 관리자·직원으로 바꿀 수 없다", () => {
    expect(
      checkRoleChange({ ...role, fromRole: "director", toRole: "manager" }),
    ).toBe("last-director")
    expect(
      checkRoleChange({ ...role, fromRole: "director", toRole: "staff" }),
    ).toBe("last-director")
  })

  it("활성 원장이 둘 이상이면 다른 원장을 관리자로 바꿀 수 있다", () => {
    expect(
      checkRoleChange({
        ...role,
        fromRole: "director",
        toRole: "manager",
        activeDirectorCount: 2,
      }),
    ).toBeNull()
  })
})

describe("checkTemporaryPassword", () => {
  const temp = {
    actorId: 1,
    targetId: 2,
    password: "a".repeat(STAFF_PASSWORD_MIN_LENGTH),
  }

  it("최소 길이면 정할 수 있다", () => {
    expect(checkTemporaryPassword(temp)).toBeNull()
  })

  it("최소 길이보다 한 글자 짧으면 안 된다", () => {
    expect(
      checkTemporaryPassword({
        ...temp,
        password: "a".repeat(STAFF_PASSWORD_MIN_LENGTH - 1),
      }),
    ).toBe("too-short")
  })

  it("본인 비밀번호는 여기서 정할 수 없다", () => {
    expect(checkTemporaryPassword({ ...temp, targetId: 1 })).toBe("self")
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
