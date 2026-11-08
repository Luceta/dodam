"use server"

import { sql, type PostgresAdapter } from "@payloadcms/db-postgres"
import { updateTag } from "next/cache"
import { headers } from "next/headers"

import { isActiveStaff } from "@/collections/staff-access"
import { getIntakePayload } from "@/lib/intake/access"
import { siteSettingsTag } from "@/lib/site-settings"
import {
  checkDeleteAccount,
  createStaffUser,
  type DeleteRefusal,
  type StaffRole,
} from "@/lib/staff"
import { parseVerificationCode } from "@/lib/verification-code"

// 접수 마감 스위치 저장(PRD 11-2, 13-2). 로그인한 활성 직원만 바꿀 수 있다(IntakeSettings.access.update 도 같은 규칙).
// 공개 화면은 스위치를 요청마다 읽어(settings.ts, 캐시 없음) 다음 새로고침에 바로 반영된다. 바꾼 기록은 남기지 않는다(PRD 13-3).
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

// 원장 전용 검색 등록 화면(/admin/search)의 저장. 로그인한 활성 원장만 쓸 수 있다(SiteSettings.access.update 도 같은 규칙).
// 태그 전체를 붙여 넣어도 content 값만 저장하고, 형식이 틀린 칸이 있으면 아무것도 저장하지 않는다.
// 저장 뒤 updateTag 로 공개 화면 캐시(getSiteVerification)를 바로 만료시켜 다음 요청 head 에 반영한다.
export async function saveSiteVerification(input: {
  google: string
  naver: string
}): Promise<{
  ok: boolean
  invalid?: ("google" | "naver")[]
  saved?: { google: string; naver: string }
}> {
  try {
    const auth = await requireDirector()
    if (!auth) return { ok: false }
    const google = parseVerificationCode(String(input.google ?? ""))
    const naver = parseVerificationCode(String(input.naver ?? ""))
    const invalid = [
      ...(google === null ? (["google"] as const) : []),
      ...(naver === null ? (["naver"] as const) : []),
    ]
    if (google === null || naver === null) return { ok: true, invalid }
    await auth.payload.updateGlobal({
      slug: "site-settings",
      data: { googleVerification: google, naverVerification: naver },
      user: auth.user,
      overrideAccess: false,
      depth: 0,
    })
    updateTag(siteSettingsTag)
    return { ok: true, saved: { google, naver } }
  } catch {
    return { ok: false }
  }
}
