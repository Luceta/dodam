import type { Payload } from "payload"

// 직원 계정 만들기(PRD 13-3). 원장 전용 관리자 계정 화면(/admin/staff)과 서버 스크립트가 함께 쓴다.
// 서버 스크립트(scripts/create-staff-user.ts)도 불러 쓰므로 server-only 표시를 두지 않는다(Payload 인스턴스를 받기만 한다).
// 비밀번호는 받기만 하고 출력·저장(해시 외)하지 않는다. 같은 이메일이 있으면 만들지 않는다.
// 계정 삭제는 원장 전용 화면의 서버 액션(src/components/admin/actions.ts)이 한다(사용자 결정 2026-11-07).

/** 직원 비밀번호 최소 길이(확인 필요 2번의 이전PRD 잠정값) */
export const STAFF_PASSWORD_MIN_LENGTH = 10
export const staffRoles = ["director", "manager", "staff"] as const
export type StaffRole = (typeof staffRoles)[number]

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

// 원장 전용 관리자 계정 화면(사용자 결정 2026-11-07, PRD 17장 관리자 계정 관리의 1차 선반영)의 규칙.
// 그만둔 관리자 계정은 지운다(열람 기록에는 이름·이메일이 남는다).
// 본인과 마지막 활성 원장은 지울 수 없다. 원장이 0명이 되면 아무도 계정을 관리할 수 없다.

export type DeleteRefusal = "self" | "last-director"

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
    input.targetRole === "director" &&
    input.targetIsActive &&
    input.activeDirectorCount <= 1
  ) {
    return "last-director"
  }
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
