"use server"

import { sql, type PostgresAdapter } from "@payloadcms/db-postgres"
import { headers } from "next/headers"

import { isActiveStaff } from "@/collections/staff-access"
import { isValidPublicId } from "@/lib/ids"
import { getIntakePayload } from "@/lib/intake/access"
import { clearIntakeReply, writeIntakeReply } from "@/lib/intake/admin"
import { parseReplyBody } from "@/lib/intake/reply"
import {
  checkDeleteAccount,
  createStaffUser,
  type DeleteRefusal,
  type StaffRole,
} from "@/lib/staff"

import {
  parseIntakeSchedule,
  type IntakeScheduleField,
} from "./intake-schedule-input"

// 접수 마감 스위치 저장(PRD 11-2, 13-2). 로그인한 활성 직원만 바꿀 수 있다(IntakeSettings.access.update 도 같은 규칙).
// 공개 화면은 스위치를 서버에서 요청마다 읽는다(settings.ts, 서버 캐시 없음). 게시판을 이미 본 방문자의 브라우저는 이전 화면을 기억하지만(intake/page.tsx), 다시 들어올 때 내용을 새로 받고 글쓰기를 누를 때도 서버에 다시 묻는다. 바꾼 기록은 남기지 않는다(PRD 13-3).
export async function setIntakeOpen(
  isOpen: boolean,
): Promise<{ ok: boolean; isOpen?: boolean }> {
  const payload = await getIntakePayload()
  const { user } = await payload.auth({ headers: await headers() })
  if (!isActiveStaff(user)) return { ok: false }
  const saved = await payload.updateGlobal({
    slug: "intake-settings",
    data: { isOpen: isOpen === true },
    user,
    overrideAccess: false,
    depth: 0,
  })
  return { ok: true, isOpen: saved.isOpen !== false }
}

// 병원 답변 쓰기·고치기·지우기(사용자 결정 2026-11-14: 현재 홈페이지처럼 직원이 글에 답하면 답변완료, 지우면 답변대기).
// 원장·관리자·직원 모두 쓴다(PRD 16장 상태 변경과 같은 권한). 답변 본문·입력값은 로그와 응답에 담지 않는다.
// 접수 글 표·공개 게시판은 요청마다 읽으므로 따로 캐시를 비울 것이 없다.
export async function saveIntakeReply(
  publicId: string,
  body: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const payload = await getIntakePayload()
    const { user } = await payload.auth({ headers: await headers() })
    if (!isActiveStaff(user) || !user)
      return { ok: false, message: "다시 로그인해 주세요." }
    if (!isValidPublicId(publicId))
      return { ok: false, message: "글을 찾지 못했습니다." }
    const parsed = parseReplyBody(body)
    if (!parsed.ok) return parsed
    const saved = await writeIntakeReply(
      payload,
      publicId,
      {
        id: Number(user.id),
        name: typeof user.name === "string" ? user.name : null,
        email: user.email,
      },
      parsed.body,
    )
    return saved
      ? { ok: true }
      : { ok: false, message: "글을 찾지 못했습니다." }
  } catch {
    return { ok: false, message: "저장하지 못했습니다. 다시 시도해 주세요." }
  }
}

export async function deleteIntakeReply(
  publicId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const payload = await getIntakePayload()
    const { user } = await payload.auth({ headers: await headers() })
    if (!isActiveStaff(user))
      return { ok: false, message: "다시 로그인해 주세요." }
    if (!isValidPublicId(publicId))
      return { ok: false, message: "글을 찾지 못했습니다." }
    return (await clearIntakeReply(payload, publicId))
      ? { ok: true }
      : { ok: false, message: "글을 찾지 못했습니다." }
  } catch {
    return { ok: false, message: "지우지 못했습니다. 다시 시도해 주세요." }
  }
}

// 다음 초진 접수 일시·마감 안내문 저장(사용자 결정 2026-11-14: 2개월마다 바뀌어 직원이 관리자 초진접수 화면에서 고친다).
// 접수 열기·마감과 같은 권한(로그인한 활성 직원 모두, PRD 16장)이다. intake-settings 의 다른 칸(isOpen)은 건드리지 않는다.
// 저장하면 intake-settings 훅이 공개 화면 캐시(getIntakeCopy)를 비워 첫 새로고침에 반영된다.
// 입력값은 로그에 남기지 않는다.
export async function saveIntakeSchedule(input: {
  nextOpenAt: string
  closedNotice: string
}): Promise<
  { ok: true } | { ok: false; message: string; field?: IntakeScheduleField }
> {
  try {
    const payload = await getIntakePayload()
    const { user } = await payload.auth({ headers: await headers() })
    if (!isActiveStaff(user))
      return { ok: false, message: "다시 로그인해 주세요." }
    const parsed = parseIntakeSchedule(input, Date.now())
    if (!parsed.ok) return parsed
    await payload.updateGlobal({
      slug: "intake-settings",
      data: parsed.value,
      user,
      overrideAccess: false,
      depth: 0,
    })
    return { ok: true }
  } catch {
    return { ok: false, message: "저장하지 못했습니다. 다시 시도해 주세요." }
  }
}

// 원장 전용 관리자 계정 화면의 저장(사용자 결정 2026-11-07). 로그인한 활성 원장만 쓸 수 있다.
// 화면에서 새로 만드는 계정은 관리자·원장뿐이다(직원 역할은 만들지 않는다).
// Users 의 접근 규칙은 만들기·남의 계정 바꾸기를 막아 두었으므로, 여기서 원장인지 확인한 뒤 overrideAccess 로 바꾼다.
// 비밀번호·입력값은 로그에 남기지 않고 응답에도 담지 않는다.
async function requireDirector() {
  const payload = await getIntakePayload()
  const { user } = await payload.auth({ headers: await headers() })
  if (!isActiveStaff(user) || user?.role !== "director") return null
  return { payload, user }
}

export async function createStaffAccount(input: {
  email: string
  name: string
  role: StaffRole
  password: string
}): Promise<{ ok: boolean; result?: "created" | "exists" | "invalid" }> {
  try {
    const auth = await requireDirector()
    if (!auth) return { ok: false }
    if (input.role !== "manager" && input.role !== "director") {
      return { ok: true, result: "invalid" }
    }
    const result = await createStaffUser(auth.payload, {
      email: String(input.email ?? ""),
      name: String(input.name ?? ""),
      role: input.role,
      password: String(input.password ?? ""),
    })
    return { ok: true, result }
  } catch {
    // DB 오류 등은 화면의 "저장하지 못했습니다" 안내로 보낸다(입력값은 남기지 않는다)
    return { ok: false }
  }
}

// 그만둔 관리자 계정을 지운다(사용자 결정 2026-11-07). 세션은 함께 지워지고(ON DELETE CASCADE),
// 열람 기록은 계정 연결만 비고(ON DELETE SET NULL) 볼 때 남긴 이름·이메일은 그대로 남는다.
// 원장 둘이 동시에 서로를 지워 원장이 0명이 되지 않게, 트랜잭션 안에서 계정 삭제 잠금을 먼저 잡고 센 뒤 지운다.
const STAFF_DELETE_LOCK_KEY = 72_011_070

export async function deleteStaffAccount(
  userId: number,
): Promise<{ ok: boolean; refusal?: DeleteRefusal }> {
  const auth = await requireDirector().catch(() => null)
  if (!auth || !Number.isInteger(userId)) return { ok: false }
  const { payload, user } = auth
  const transactionID = await payload.db.beginTransaction().catch(() => null)
  if (transactionID === null) return { ok: false }
  const req = { transactionID }
  try {
    const adapter = payload.db as unknown as PostgresAdapter
    const tx = adapter.sessions[await transactionID]?.db ?? adapter.drizzle
    // 트랜잭션이 끝날 때 풀리는 잠금. 동시에 들어온 삭제는 앞의 삭제가 끝난 뒤의 원장 수를 센다
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(${STAFF_DELETE_LOCK_KEY})`,
    )
    const [target, { totalDocs: activeDirectorCount }] = await Promise.all([
      payload
        .findByID({
          collection: "users",
          id: userId,
          overrideAccess: true,
          depth: 0,
          req,
        })
        .catch(() => null),
      payload.count({
        collection: "users",
        where: {
          role: { equals: "director" },
          isActive: { not_equals: false },
        },
        overrideAccess: true,
        req,
      }),
    ])
    if (!target) {
      await payload.db.rollbackTransaction(transactionID)
      return { ok: false }
    }
    const refusal = checkDeleteAccount({
      actorId: Number(user.id),
      targetId: Number(target.id),
      targetRole: target.role as StaffRole,
      targetIsActive: target.isActive !== false,
      activeDirectorCount,
    })
    if (refusal) {
      await payload.db.rollbackTransaction(transactionID)
      return { ok: false, refusal }
    }
    await payload.delete({
      collection: "users",
      id: userId,
      overrideAccess: true,
      depth: 0,
      req,
    })
    await payload.db.commitTransaction(transactionID)
    return { ok: true }
  } catch {
    await payload.db.rollbackTransaction(transactionID).catch(() => {})
    return { ok: false }
  }
}
