"use server"

import { headers } from "next/headers"
import type { Payload, PayloadRequest } from "payload"

import { logActionError } from "@/lib/action-log"
import { lockInTransaction, withTransaction } from "@/lib/db-transaction"

import {
  canDeleteIntake,
  canManageStaffAccounts,
  isActiveStaff,
} from "@/collections/staff-access"
import { isValidPublicId } from "@/lib/ids"
import { getIntakePayload } from "@/lib/intake/access"
import {
  auditActorOf,
  clearIntakeReply,
  DELETE_SELECTED_MAX,
  deleteAllIntakeRequests,
  deleteIntakeRequest,
  deleteIntakeRequests,
  writeIntakeReply,
} from "@/lib/intake/admin"
import {
  parseIntakeSearchInput,
  type IntakeFilter,
} from "@/lib/intake/admin-filter"
import { hashBirthDate, hashPhone, hashPhoneLast4 } from "@/lib/intake/protect"
import { parseReplyBody } from "@/lib/intake/reply"
import {
  checkDeleteAccount,
  checkRoleChange,
  checkTemporaryPassword,
  createStaffUser,
  isAssignableRole,
  type DeleteRefusal,
  type RoleChangeRefusal,
  type StaffRole,
  type TemporaryPasswordRefusal,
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

// 접수 글 전화번호·생년월일 찾기(PRD 17-2 초진접수 조회 2차, F030). 모든 역할이 쓴다(PRD 16장).
// 전화번호는 전체 번호나 뒷자리 4자리, 생년월일은 주민등록번호 앞 6자리다(사용자 요청 2026-11-16).
// 입력을 해시로 바꿔 돌려주고, 화면은 주소에 해시(?ph=·?p4=·?bd=)만 둔다. 평문은 주소·로그·응답에 남기지 않는다.
// 이름은 암호화되어 있어 찾을 수 없다.
export async function hashIntakeSearch(input: {
  phone: string
  birth: string
}): Promise<
  | {
      ok: true
      search: Pick<
        IntakeFilter,
        "phoneHash" | "phoneLast4Hash" | "birthDateHash"
      >
    }
  | { ok: false; field?: "phone" | "birth"; message: string }
> {
  let payload: Payload | undefined
  try {
    payload = await getIntakePayload()
    const { user } = await payload.auth({ headers: await headers() })
    if (!isActiveStaff(user))
      return { ok: false, message: "다시 로그인해 주세요." }
    const parsed = parseIntakeSearchInput(input ?? {})
    if (!parsed.ok) return parsed
    const { phone, birth } = parsed
    return {
      ok: true,
      search: {
        phoneHash: phone?.kind === "full" ? hashPhone(phone.digits) : undefined,
        phoneLast4Hash:
          phone?.kind === "last4" ? hashPhoneLast4(phone.digits) : undefined,
        birthDateHash: birth ? hashBirthDate(birth) : undefined,
      },
    }
  } catch (error) {
    logActionError(payload, "접수 글 찾기", error)
    return { ok: false, message: "찾지 못했습니다. 다시 시도해 주세요." }
  }
}

// 접수 글 지우기(사용자 요청 2026-11-16: Creatorlink 처럼 글마다, 또는 접수를 마감하고 처리를 마친 뒤 전체를 지운다).
// 원장·관리자만 쓴다(canDeleteIntake). 지우면 되돌릴 수 없고, 감사 로그에는 누가·언제·몇 건만 남는다(admin.ts).
// 공개 게시판·관리 목록은 요청마다 읽으므로 따로 캐시를 비울 것이 없다.
const DELETE_FAILED = "지우지 못했습니다. 다시 시도해 주세요."

export async function deleteIntakePost(
  publicId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  let payload: Payload | undefined
  try {
    payload = await getIntakePayload()
    const { user } = await payload.auth({ headers: await headers() })
    if (!canDeleteIntake(user) || !user)
      return { ok: false, message: "원장·관리자만 지울 수 있습니다." }
    if (!isValidPublicId(publicId))
      return { ok: false, message: "이미 지워진 글입니다." }
    const deleted = await deleteIntakeRequest(
      payload,
      publicId,
      auditActorOf(user),
    )
    return deleted
      ? { ok: true }
      : { ok: false, message: "이미 지워진 글입니다." }
  } catch (error) {
    logActionError(payload, "접수 글 삭제", error)
    return { ok: false, message: DELETE_FAILED }
  }
}

/** 목록에서 고른 글들(선택 삭제). 지운 글 수를 돌려준다 */
export async function deleteSelectedIntakePosts(
  publicIds: string[],
): Promise<{ ok: true; deleted: number } | { ok: false; message: string }> {
  let payload: Payload | undefined
  try {
    payload = await getIntakePayload()
    const { user } = await payload.auth({ headers: await headers() })
    if (!canDeleteIntake(user) || !user)
      return { ok: false, message: "원장·관리자만 지울 수 있습니다." }
    const ids = Array.isArray(publicIds) ? publicIds.map(String) : []
    if (ids.length === 0)
      return { ok: false, message: "지울 글을 골라 주세요." }
    if (ids.length > DELETE_SELECTED_MAX || !ids.every(isValidPublicId))
      return { ok: false, message: DELETE_FAILED }
    const deleted = await deleteIntakeRequests(payload, ids, auditActorOf(user))
    return deleted > 0
      ? { ok: true, deleted }
      : { ok: false, message: "이미 지워진 글입니다." }
  } catch (error) {
    logActionError(payload, "접수 글 선택 삭제", error)
    return { ok: false, message: DELETE_FAILED }
  }
}

export async function deleteAllIntakePosts(): Promise<
  { ok: true; deleted: number } | { ok: false; message: string }
> {
  let payload: Payload | undefined
  try {
    payload = await getIntakePayload()
    const { user } = await payload.auth({ headers: await headers() })
    if (!canDeleteIntake(user) || !user)
      return { ok: false, message: "원장·관리자만 지울 수 있습니다." }
    const result = await deleteAllIntakeRequests(payload, auditActorOf(user))
    return result.ok
      ? result
      : {
          ok: false,
          message: "접수가 열려 있습니다. 접수를 마감한 뒤에 지워 주세요.",
        }
  } catch (error) {
    logActionError(payload, "접수 글 전체 삭제", error)
    return { ok: false, message: DELETE_FAILED }
  }
}

// 병원 답변 쓰기·고치기·지우기(사용자 결정 2026-11-14: 현재 홈페이지처럼 직원이 글에 답하면 답변완료, 지우면 답변대기).
// 원장·관리자·직원 모두 쓴다(PRD 16장 상태 변경과 같은 권한). 답변 본문·입력값은 로그와 응답에 담지 않는다.
// 바꿀 때마다 감사 로그에 상태 변경을 남긴다(admin.ts, 기록이 실패하면 저장하지 않는다).
// 접수 글 표·공개 게시판은 요청마다 읽으므로 따로 캐시를 비울 것이 없다.
export async function saveIntakeReply(
  publicId: string,
  body: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  let payload: Payload | undefined
  try {
    payload = await getIntakePayload()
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
      auditActorOf(user),
      parsed.body,
    )
    return saved
      ? { ok: true }
      : { ok: false, message: "글을 찾지 못했습니다." }
  } catch (error) {
    logActionError(payload, "병원 답변 저장", error)
    return { ok: false, message: "저장하지 못했습니다. 다시 시도해 주세요." }
  }
}

export async function deleteIntakeReply(
  publicId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  let payload: Payload | undefined
  try {
    payload = await getIntakePayload()
    const { user } = await payload.auth({ headers: await headers() })
    if (!isActiveStaff(user) || !user)
      return { ok: false, message: "다시 로그인해 주세요." }
    if (!isValidPublicId(publicId))
      return { ok: false, message: "글을 찾지 못했습니다." }
    return (await clearIntakeReply(payload, publicId, auditActorOf(user)))
      ? { ok: true }
      : { ok: false, message: "글을 찾지 못했습니다." }
  } catch (error) {
    logActionError(payload, "병원 답변 삭제", error)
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
  let payload: Payload | undefined
  try {
    payload = await getIntakePayload()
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
  } catch (error) {
    logActionError(payload, "다음 접수 일시 저장", error)
    return { ok: false, message: "저장하지 못했습니다. 다시 시도해 주세요." }
  }
}

// 원장 전용 관리자 계정 화면의 저장(사용자 결정 2026-11-07). 로그인한 활성 원장만 쓸 수 있다.
// 화면에서 새로 만드는 계정의 역할은 staff.ts assignableRoles(관리자·원장·직원)다.
// Users 의 접근 규칙은 만들기·남의 계정 바꾸기를 막아 두었으므로, 여기서 원장인지 확인한 뒤 overrideAccess 로 바꾼다.
// 비밀번호·입력값은 로그에 남기지 않고 응답에도 담지 않는다.
async function requireDirector() {
  const payload = await getIntakePayload()
  const { user } = await payload.auth({ headers: await headers() })
  if (!canManageStaffAccounts(user) || !user) return null
  return { payload, user }
}

export async function createStaffAccount(input: {
  email: string
  name: string
  role: StaffRole
  password: string
}): Promise<{ ok: boolean; result?: "created" | "exists" | "invalid" }> {
  let auth: Awaited<ReturnType<typeof requireDirector>> = null
  try {
    auth = await requireDirector()
    if (!auth) return { ok: false }
    if (!isAssignableRole(input.role)) return { ok: true, result: "invalid" }
    const result = await createStaffUser(auth.payload, {
      email: String(input.email ?? ""),
      name: String(input.name ?? ""),
      role: input.role,
      password: String(input.password ?? ""),
    })
    return { ok: true, result }
  } catch (error) {
    logActionError(auth?.payload, "계정 만들기", error)
    // DB 오류 등은 화면의 "저장하지 못했습니다" 안내로 보낸다(입력값은 남기지 않는다)
    return { ok: false }
  }
}

// 계정 지우기·역할 바꾸기·임시 비밀번호 정하기는 한 트랜잭션 안에서 계정 잠금을 먼저 잡고 한다.
// 원장 둘이 동시에 서로를 지우거나 관리자로 바꿔 원장이 0명이 되지 않게, 동시에 들어온 요청은 앞의 요청이 끝난 뒤의 원장 수를 센다.
// run 이 ok 를 돌려주면 저장하고, 거절하거나 오류가 나면 되돌린다.
const STAFF_ACCOUNT_LOCK_KEY = 72_011_070

type AccountReq = Partial<PayloadRequest>

async function withStaffAccountLock<T extends { ok: boolean }>(
  payload: Payload,
  run: (req: AccountReq) => Promise<T>,
): Promise<T | { ok: false }> {
  try {
    // 거절({ ok: false })이나 오류면 withTransaction 이 되돌린다
    return await withTransaction(payload, async (req) => {
      await lockInTransaction(payload, req, STAFF_ACCOUNT_LOCK_KEY)
      return run(req)
    })
  } catch (error) {
    logActionError(payload, "계정 변경", error)
    return { ok: false }
  }
}

/** 대상 계정과 지금 활성 원장 수(대상 포함). 대상이 없으면 null */
async function findAccountTarget(
  payload: Payload,
  userId: number,
  req: AccountReq,
) {
  const [target, { totalDocs: activeDirectorCount }] = await Promise.all([
    payload
      // 없으면 던지지 않고 null(던지면 Payload 가 트랜잭션을 끝내 정상 거절이 오류가 된다)
      .findByID({
        collection: "users",
        id: userId,
        overrideAccess: true,
        depth: 0,
        disableErrors: true,
        req,
      }),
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
  return target ? { target, activeDirectorCount } : null
}

// 그만둔 관리자 계정을 지운다(사용자 결정 2026-11-07). 세션은 함께 지워지고(ON DELETE CASCADE),
// 열람 기록은 계정 연결만 비고(ON DELETE SET NULL) 볼 때 남긴 이름·이메일은 그대로 남는다.
export async function deleteStaffAccount(
  userId: number,
): Promise<{ ok: boolean; refusal?: DeleteRefusal }> {
  const auth = await requireDirector().catch(() => null)
  if (!auth || !Number.isInteger(userId)) return { ok: false }
  const { payload, user } = auth
  return withStaffAccountLock(payload, async (req) => {
    const found = await findAccountTarget(payload, userId, req)
    if (!found) return { ok: false }
    const refusal = checkDeleteAccount({
      actorId: Number(user.id),
      targetId: Number(found.target.id),
      targetRole: found.target.role as StaffRole,
      targetIsActive: found.target.isActive !== false,
      activeDirectorCount: found.activeDirectorCount,
    })
    if (refusal) return { ok: false, refusal }
    await payload.delete({
      collection: "users",
      id: userId,
      overrideAccess: true,
      depth: 0,
      req,
    })
    return { ok: true }
  })
}

// 다른 계정의 역할을 관리자·원장으로 바꾼다(사용자 결정 2026-11-14). 본인과 마지막 활성 원장은 바꿀 수 없다.
// 바뀐 역할은 그 계정의 다음 요청부터 메뉴·권한에 반영된다(Payload 가 요청마다 계정을 다시 읽는다)
export async function changeStaffRole(
  userId: number,
  role: StaffRole,
): Promise<{ ok: boolean; refusal?: RoleChangeRefusal }> {
  const auth = await requireDirector().catch(() => null)
  if (!auth || !Number.isInteger(userId)) return { ok: false }
  const { payload, user } = auth
  return withStaffAccountLock(payload, async (req) => {
    const found = await findAccountTarget(payload, userId, req)
    if (!found) return { ok: false }
    const refusal = checkRoleChange({
      actorId: Number(user.id),
      targetId: Number(found.target.id),
      fromRole: found.target.role as StaffRole,
      toRole: String(role),
      targetIsActive: found.target.isActive !== false,
      activeDirectorCount: found.activeDirectorCount,
    })
    if (refusal) return { ok: false, refusal }
    await payload.update({
      collection: "users",
      id: userId,
      data: { role },
      overrideAccess: true,
      depth: 0,
      req,
    })
    return { ok: true }
  })
}

// 비밀번호를 잊은 관리자에게 원장이 임시 비밀번호를 정해 준다(사용자 결정 2026-11-14, 메일로 재설정하지 않는다).
// 비밀번호를 바꾸면 Payload 가 그 계정의 로그인(세션)을 모두 지워 다른 기기에서 로그아웃된다.
// 로그인 실패로 잠겨 있었으면 함께 푼다. 임시 비밀번호는 응답·로그에 담지 않는다
export async function issueTemporaryPassword(
  userId: number,
  password: string,
): Promise<{ ok: boolean; refusal?: TemporaryPasswordRefusal }> {
  const auth = await requireDirector().catch(() => null)
  if (!auth || !Number.isInteger(userId)) return { ok: false }
  const { payload, user } = auth
  const value = String(password ?? "")
  const refusal = checkTemporaryPassword({
    actorId: Number(user.id),
    targetId: userId,
    password: value,
  })
  if (refusal) return { ok: false, refusal }
  return withStaffAccountLock(payload, async (req) => {
    const found = await findAccountTarget(payload, userId, req)
    if (!found) return { ok: false }
    await payload.update({
      collection: "users",
      id: userId,
      data: { password: value },
      overrideAccess: true,
      depth: 0,
      req,
    })
    await payload.unlock({
      collection: "users",
      data: { email: found.target.email },
      overrideAccess: true,
      req,
    })
    return { ok: true }
  })
}
