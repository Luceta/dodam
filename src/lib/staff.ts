import type { Payload } from "payload"

// 직원 계정 만들기(PRD 13-3). 원장 전용 관리자 계정 화면(/admin/staff)과 서버 스크립트가 함께 쓴다.
// 서버 스크립트(scripts/create-staff-user.ts)도 불러 쓰므로 server-only 표시를 두지 않는다(Payload 인스턴스를 받기만 한다).
// 비밀번호는 받기만 하고 출력·저장(해시 외)하지 않는다. 같은 이메일이 있으면 만들지 않는다.
// 계정 삭제는 원장 전용 화면의 서버 액션(src/components/admin/actions.ts)이 한다(사용자 결정 2026-11-07).

/** 직원 비밀번호 최소 길이(확인 필요 2번의 이전PRD 잠정값) */
export const STAFF_PASSWORD_MIN_LENGTH = 10
export const staffRoles = ["director", "manager", "staff"] as const
export type StaffRole = (typeof staffRoles)[number]

/**
 * 원장이 새 계정·역할 변경에서 고를 수 있는 역할(PRD 23-2 확정 31, 사용자 요청 2026-11-16: 직원도 고른다).
 * 화면의 선택지(이 순서)·서버 액션 검사가 모두 이 목록을 쓴다
 */
export const assignableRoles = [
  "manager",
  "director",
  "staff",
] as const satisfies readonly StaffRole[]
export type AssignableRole = (typeof assignableRoles)[number]

export function isAssignableRole(role: unknown): role is AssignableRole {
  return assignableRoles.includes(role as AssignableRole)
}

export async function createStaffUser(
  payload: Payload,
  input: { email: string; name: string; role: StaffRole; password: string },
): Promise<"created" | "exists" | "invalid"> {
  const email = input.email.trim()
  if (
    !email ||
    !input.name.trim() ||
    !staffRoles.includes(input.role) ||
    input.password.length < STAFF_PASSWORD_MIN_LENGTH
  ) {
    return "invalid"
  }
  const existing = await payload.count({
    collection: "users",
    where: { email: { equals: email } },
    overrideAccess: true,
  })
  if (existing.totalDocs > 0) return "exists"
  try {
    await payload.create({
      collection: "users",
      overrideAccess: true,
      data: {
        email,
        name: input.name.trim(),
        role: input.role,
        isActive: true,
        password: input.password,
      },
    })
  } catch (error) {
    // Payload 는 이메일을 소문자로 저장해서 대소문자만 다른 이메일은 위 확인을 지나 여기서 중복으로 막힌다.
    // 형식이 틀린 이메일도 여기서 검증 오류가 난다. 입력값은 로그에 남기지 않는다
    return isDuplicateEmailError(error) ? "exists" : "invalid"
  }
  return "created"
}

function isDuplicateEmailError(error: unknown): boolean {
  const data = (error as { data?: { errors?: { path?: string }[] } })?.data
  return Boolean(data?.errors?.some((item) => item.path === "email"))
}

// 원장 전용 관리자 계정 화면(사용자 결정 2026-11-07, PRD 17장 관리자 계정 관리, 19장 계정)의 규칙.
// 그만둔 관리자 계정은 지운다(열람 기록에는 이름·이메일이 남는다).
// 본인과 마지막 활성 원장은 지울 수 없고, 역할도 바꿀 수 없다. 원장이 0명이 되면 아무도 계정을 관리할 수 없다.

export type DeleteRefusal = "self" | "last-director"
export type RoleChangeRefusal = "self" | "last-director" | "invalid-role"
export type TemporaryPasswordRefusal = "self" | "too-short"

/**
 * 이 변경으로 활성 원장이 0명이 되는지. 활성 원장이던 계정이 원장이 아니게 되거나(역할 변경·삭제·비활성)
 * 지금 활성 원장 수(대상 포함)가 1 이하이면 그렇다. 지우기·역할 바꾸기·Users 훅이 함께 쓴다
 */
export function wouldRemoveLastDirector(input: {
  wasActiveDirector: boolean
  staysActiveDirector: boolean
  activeDirectorCount: number
}): boolean {
  return (
    input.wasActiveDirector &&
    !input.staysActiveDirector &&
    input.activeDirectorCount <= 1
  )
}

/** 계정을 지워도 되는지. 지울 수 없으면 이유를 돌려준다 */
export function checkDeleteAccount(input: {
  actorId: number
  targetId: number
  targetRole: StaffRole
  targetIsActive: boolean
  /** 지금 활성인 원장 수(대상 포함) */
  activeDirectorCount: number
}): DeleteRefusal | null {
  if (input.actorId === input.targetId) return "self"
  if (
    wouldRemoveLastDirector({
      wasActiveDirector:
        input.targetRole === "director" && input.targetIsActive,
      staysActiveDirector: false,
      activeDirectorCount: input.activeDirectorCount,
    })
  ) {
    return "last-director"
  }
  return null
}

/**
 * 역할을 바꿔도 되는지(사용자 결정 2026-11-14, 2026-11-16). 고를 수 있는 역할은 assignableRoles(관리자·원장·직원)다.
 * 본인 역할은 바꿀 수 없고, 마지막 활성 원장을 다른 역할로 바꿀 수 없다
 */
export function checkRoleChange(input: {
  actorId: number
  targetId: number
  fromRole: StaffRole
  toRole: string
  targetIsActive: boolean
  /** 지금 활성인 원장 수(대상 포함) */
  activeDirectorCount: number
}): RoleChangeRefusal | null {
  if (!isAssignableRole(input.toRole)) return "invalid-role"
  if (input.actorId === input.targetId) return "self"
  if (
    wouldRemoveLastDirector({
      wasActiveDirector: input.fromRole === "director" && input.targetIsActive,
      staysActiveDirector: input.toRole === "director",
      activeDirectorCount: input.activeDirectorCount,
    })
  ) {
    return "last-director"
  }
  return null
}

/**
 * 원장이 다른 계정의 임시 비밀번호를 정해도 되는지(사용자 결정 2026-11-14: 비밀번호 재설정은 원장 임시 비밀번호만).
 * 본인 비밀번호는 Payload 계정 화면에서 바꾼다. 길이는 새 계정과 같은 최소 길이다
 */
export function checkTemporaryPassword(input: {
  actorId: number
  targetId: number
  password: string
}): TemporaryPasswordRefusal | null {
  if (input.actorId === input.targetId) return "self"
  if (input.password.length < STAFF_PASSWORD_MIN_LENGTH) return "too-short"
  return null
}

/** 계정을 만들 때 고정할 값. 첫 계정(가입 화면)은 계정을 관리할 수 있게 원장으로 만든다 */
export function initialAccountFields(existingUserCount: number): {
  role?: StaffRole
  isActive: true
} {
  return existingUserCount === 0
    ? { role: "director", isActive: true }
    : { isActive: true }
}
