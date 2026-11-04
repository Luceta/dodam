import type { Payload } from "payload"

// 직원 계정 만들기(PRD 13-3). 1차에는 계정 관리 화면이 없어 서버 쪽에서만 만든다.
// 서버 스크립트(scripts/create-staff-user.ts)도 불러 쓰므로 server-only 표시를 두지 않는다(Payload 인스턴스를 받기만 한다).
// 비밀번호는 받기만 하고 출력·저장(해시 외)하지 않는다. 같은 이메일이 있으면 만들지 않는다. 지우기·바꾸기는 없다.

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
  return "created"
}
