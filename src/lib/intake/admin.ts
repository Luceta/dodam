import "server-only"

import { sql, type PostgresAdapter } from "@payloadcms/db-postgres"
import type { CollectionSlug, Payload, PayloadRequest, Where } from "payload"

import { logActionError } from "../action-log"
import {
  transactionDb,
  withTransaction,
  type TransactionReq,
} from "../db-transaction"
import { isoDateTime } from "../kst"
import { staffRoles, type StaffRole } from "../staff"
import { intakeFilterWhere, type IntakeFilter } from "./admin-filter"
import { postRateLimitKey, rateLimitKeyPrefix } from "./password-check"
import {
  decryptField,
  encryptField,
  hashBirthDate,
  hashPhoneLast4,
} from "./protect"
import type {
  AdminIntakeDetail,
  AdminIntakeListItem,
  AdminIntakeRawContent,
  AdminIntakeRevision,
  EncryptedText,
  IntakeStatus,
  PublicId,
} from "./types"

// 1차 어드민 초진접수 조회(PRD 11-2, 13-3). 부르는 쪽(커스텀 뷰·Server Action)이 로그인·isActive 를 먼저 검사한다.
// 2차: 목록 필터·전화번호(전체·뒷자리)·생년월일 찾기(admin-filter.ts), 병원 답변 쓰기·지우기(writeIntakeReply·clearIntakeReply, 답변완료·답변대기),
// 작성자 수정 이력 열람(getAdminRevisions). 원문 열람·수정 이력 열람·상태 변경은 감사 로그에 행위와 함께 남긴다(PRD 18장).
// 글마다·마감 뒤 전체 삭제(deleteIntakeRequest·deleteAllIntakeRequests, 사용자 요청 2026-11-16: Creatorlink 처럼 접수를 마치면 지운다).
// 같은 전화번호 글 수(중복 표시)는 볼 때마다 다시 센다. 글을 지워도 표시가 맞다.
// 목록·상세는 마스킹 값만 담고, 원문·수정 이력은 부를 때만 복호화한다. 결과는 캐시하지 않는다.
// 마스킹 규칙은 확인 필요 10번이라 PRD 예시 모양(홍*, 010-****-1234)만 따른다.

/** 감사 로그에 남기는 사람. role 은 볼 때의 역할이다 */
export type AuditActor = {
  id: number
  name?: string | null
  email?: string | null
  role?: string | null
}

/** 감사 로그에 남길 사람을 로그인한 계정에서 만든다(볼 때의 역할 포함). 뷰와 Server Action 이 같이 쓴다 */
export function auditActorOf(
  user: NonNullable<PayloadRequest["user"]>,
): AuditActor {
  return {
    id: Number(user.id),
    name: typeof user.name === "string" ? user.name : null,
    email: user.email,
    role: typeof user.role === "string" ? user.role : null,
  }
}

/** 이 파일이 남기는 감사 로그 행위(audit-logs action). 비우면 1차의 상세(마스킹) 열람이다 */
export type IntakeAuditAction =
  | "raw-view"
  | "revision-view"
  | "status-change"
  | "delete"
  | "bulk-delete"
  | "author-delete"

const decrypt = (value: unknown) =>
  value ? decryptField(String(value) as EncryptedText) : ""

/** "홍길동" → "홍*" */
export function maskAdminName(name: string): string {
  const [first = ""] = Array.from(name.trim())
  return `${first}*`
}

/** "010-1234-5678" → "010-****-5678" (앞 3자리·뒤 4자리만 남긴다) */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "")
  if (digits.length < 7) return "****"
  return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`
}

const iso = (value: unknown) =>
  isoDateTime(new Date(String(value)).toISOString())

/** 최신 접수가 위인 한 쪽. 공개 게시판(requests.ts listPublicIntakes)과 같은 순서다(사용자 결정 2026-11-14) */
export async function listAdminIntakes(
  payload: Payload,
  page: number,
  pageSize: number,
  filter: IntakeFilter = {},
): Promise<{
  items: AdminIntakeListItem[]
  totalPages: number
  totalDocs: number
}> {
  const samePhoneHash = filter.samePhoneAs
    ? await phoneHashOf(payload, filter.samePhoneAs)
    : undefined
  const result = await payload.find({
    collection: "intake-requests",
    where: intakeFilterWhere(filter, samePhoneHash),
    sort: "-receivedAt",
    page,
    limit: pageSize,
    depth: 0,
    overrideAccess: true,
  })
  const samePhone = await countSamePhone(
    payload,
    result.docs.map((doc) => String(doc.phoneHash ?? "")),
  )
  return {
    totalPages: Math.max(1, result.totalPages),
    totalDocs: result.totalDocs,
    items: result.docs.map((doc) => ({
      publicId: String(doc.publicId) as PublicId,
      receivedAt: iso(doc.receivedAt),
      title: String(doc.title),
      maskedName: maskAdminName(decrypt(doc.name)),
      maskedPhone: maskPhone(decrypt(doc.phone)),
      preferredDoctor:
        typeof doc.preferredDoctor === "number"
          ? doc.preferredDoctor
          : undefined,
      samePhoneCount: samePhone.get(String(doc.phoneHash ?? "")) ?? 1,
      isEditedByAuthor: Number(doc.editCount ?? 0) > 0,
      status: statusOf(doc.status),
    })),
  }
}

/** 전화번호 해시마다 글 수(중복 표시). 빈 해시는 세지 않는다 */
async function countSamePhone(
  payload: Payload,
  hashes: readonly string[],
): Promise<Map<string, number>> {
  const unique = [...new Set(hashes.filter(Boolean))]
  const counts = new Map<string, number>()
  if (unique.length === 0) return counts
  const { docs } = await payload.find({
    collection: "intake-requests",
    where: { phoneHash: { in: unique } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    select: { phoneHash: true },
  })
  for (const doc of docs) {
    const hash = String(doc.phoneHash)
    counts.set(hash, (counts.get(hash) ?? 0) + 1)
  }
  return counts
}

/** 중복 모아 보기(?dup=): 그 글의 전화번호 해시. 글이 없으면 null */
async function phoneHashOf(
  payload: Payload,
  publicId: PublicId,
): Promise<string | null> {
  const { docs } = await payload.find({
    collection: "intake-requests",
    where: { publicId: { equals: publicId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    select: { phoneHash: true },
  })
  return docs[0]?.phoneHash ? String(docs[0].phoneHash) : null
}

/**
 * 뒷자리·생년월일 찾기 칸(사용자 요청 2026-11-16)이 생기기 전 글은 해시가 비어 있다.
 * 찾기 폼을 제출할 때(Server Action, 화면을 그리는 GET 이 아님) 빈 글을 원문에서 채운다. 한 번 채우면 빈 글이 없어 다음부터는 조회만 한다.
 * 글마다 "아직 비어 있을 때만" 쓰는 조건부 UPDATE 로 따로 저장한다(2026-11-16 리뷰):
 * - 읽은 뒤 작성자가 그 글을 고쳤으면(새 해시가 이미 채워짐) 옛 값으로 덮어쓰지 않는다
 * - 두 사람이 동시에 찾아도 같은 값을 쓰거나 건너뛸 뿐이다
 * - 한 글이 실패해도(복호화·그 사이 삭제 등) 로그만 남기고 나머지는 채운다
 * 해시 두 칸만 바꾸고 글 내용·수정 횟수·처리 상태는 그대로 둔다. 원문은 메모리에서만 쓰고 남기지 않는다
 */
export async function fillIntakeSearchHashes(payload: Payload): Promise<void> {
  const { docs } = await payload.find({
    collection: "intake-requests",
    where: {
      or: [
        { phoneLast4Hash: { exists: false } },
        { birthDateHash: { exists: false } },
      ],
    },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    select: { phone: true, residentIdFront7: true },
  })
  const db = (payload.db as unknown as PostgresAdapter).drizzle
  for (const doc of docs) {
    try {
      const phoneLast4Hash = hashPhoneLast4(decrypt(doc.phone))
      const birthDateHash = hashBirthDate(decrypt(doc.residentIdFront7))
      await db.execute(sql`
        UPDATE intake_requests
        SET phone_last4_hash = ${phoneLast4Hash}, birth_date_hash = ${birthDateHash}
        WHERE id = ${Number(doc.id)}
          AND (phone_last4_hash IS NULL OR birth_date_hash IS NULL)`)
    } catch (error) {
      logActionError(payload, `접수 글 ${doc.id} 검색 해시 채우기`, error)
    }
  }
}

const statusOf = (value: unknown): IntakeStatus =>
  value === "answered" ? "answered" : "waiting"

async function findRequest(
  payload: Payload,
  publicId: PublicId,
  req?: TransactionReq,
) {
  const { docs } = await payload.find({
    collection: "intake-requests",
    where: { publicId: { equals: publicId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  return docs[0]
}

/** 상세(마스킹). 글이 없으면 undefined. 내부 id 는 열람 기록에만 쓰고 화면에 내보내지 않는다 */
export async function getAdminDetail(
  payload: Payload,
  publicId: PublicId,
): Promise<{ detail: AdminIntakeDetail; requestId: number } | undefined> {
  const doc = await findRequest(payload, publicId)
  if (!doc) return undefined
  return {
    requestId: Number(doc.id),
    detail: {
      publicId,
      title: String(doc.title),
      isSecret: doc.isSecret !== false,
      maskedName: maskAdminName(decrypt(doc.name)),
      maskedResidentIdFront7: "******",
      maskedPhone: maskPhone(decrypt(doc.phone)),
      preferredDoctor:
        typeof doc.preferredDoctor === "number"
          ? doc.preferredDoctor
          : undefined,
      hasMemo: Boolean(doc.memo),
      receivedAt: iso(doc.receivedAt),
      consentAgreed: doc.consentAgreed === true,
      consentAt: iso(doc.consentAt),
      consentVersion: Number(doc.consentVersion),
      isEditedByAuthor: Number(doc.editCount ?? 0) > 0,
      editedAt: doc.editedAt ? iso(doc.editedAt) : undefined,
      samePhoneCount:
        (await countSamePhone(payload, [String(doc.phoneHash ?? "")])).get(
          String(doc.phoneHash ?? ""),
        ) ?? 1,
      status: statusOf(doc.status),
      reply:
        doc.replyBody && doc.repliedAt
          ? {
              body: decrypt(doc.replyBody),
              repliedAt: iso(doc.repliedAt),
              repliedByName: String(doc.repliedByName ?? ""),
            }
          : undefined,
    },
  }
}

/**
 * 병원 답변을 쓰거나 고친다. 답변완료로 바꾸고 답변한 사람(처리자)·답변 일시(처리 일시)를 남긴다.
 * 바꾸기와 감사 로그(상태 변경)를 한 트랜잭션으로 남겨, 기록이 실패하면 답변도 저장하지 않는다.
 * 글이 없으면 false. 본문 검증(reply.ts)은 부르는 쪽이 먼저 한다. 접수 글 내용은 건드리지 않는다
 */
export async function writeIntakeReply(
  payload: Payload,
  publicId: PublicId,
  actor: AuditActor,
  body: string,
): Promise<boolean> {
  return withTransaction(payload, async (req) => {
    const doc = await findRequest(payload, publicId, req)
    if (!doc) return false
    await payload.update({
      collection: "intake-requests",
      id: doc.id,
      overrideAccess: true,
      depth: 0,
      req,
      data: {
        replyBody: encryptField(body),
        repliedAt: new Date().toISOString(),
        repliedBy: actor.id,
        repliedByName: actor.name || actor.email || "",
        status: "answered",
      },
    })
    await writeAudit(payload, {
      actor,
      action: "status-change",
      request: Number(doc.id),
      req,
    })
    return true
  })
}

/** 병원 답변을 지우고 답변대기로 되돌린다. 감사 로그(상태 변경)와 한 트랜잭션이다. 글이 없으면 false */
export async function clearIntakeReply(
  payload: Payload,
  publicId: PublicId,
  actor: AuditActor,
): Promise<boolean> {
  return withTransaction(payload, async (req) => {
    const doc = await findRequest(payload, publicId, req)
    if (!doc) return false
    await payload.update({
      collection: "intake-requests",
      id: doc.id,
      overrideAccess: true,
      depth: 0,
      req,
      data: {
        replyBody: null,
        repliedAt: null,
        repliedBy: null,
        repliedByName: null,
        status: "waiting",
      },
    })
    await writeAudit(payload, {
      actor,
      action: "status-change",
      request: Number(doc.id),
      req,
    })
    return true
  })
}

/** 원문 보기: 이 응답에만 복호화한 값을 담는다. 부르는 쪽이 먼저 감사 로그(raw-view)를 남긴다 */
export async function getAdminRaw(
  payload: Payload,
  publicId: PublicId,
): Promise<AdminIntakeRawContent | undefined> {
  const doc = await findRequest(payload, publicId)
  if (!doc) return undefined
  return {
    publicId,
    name: decrypt(doc.name),
    residentIdFront7: decrypt(doc.residentIdFront7),
    phone: decrypt(doc.phone),
    memo: doc.memo ? decrypt(doc.memo) : undefined,
  }
}

/**
 * 작성자 수정 이력(최근 수정이 위). 수정마다 그 수정 전의 내용을 복호화해 이 응답에만 담는다.
 * 부르는 쪽이 먼저 감사 로그(revision-view)를 남긴다. 풀 수 없는 이력은 건너뛰지 않고 빈 값으로 보인다
 */
export async function getAdminRevisions(
  payload: Payload,
  requestId: number,
): Promise<AdminIntakeRevision[]> {
  const { docs } = await payload.find({
    collection: "intake-request-revisions",
    where: { request: { equals: requestId } },
    sort: "-editedAt",
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })
  return docs.map((doc) => {
    let before: Record<string, unknown> = {}
    try {
      before = JSON.parse(decrypt(doc.previousContent)) as Record<
        string,
        unknown
      >
    } catch {
      // 복호화·해석에 실패하면 일시만 보인다
    }
    const text = (value: unknown) => (typeof value === "string" ? value : "")
    return {
      editedAt: iso(doc.editedAt),
      title: text(before.title),
      name: text(before.name),
      residentIdFront7: text(before.residentIdFront7),
      phone: text(before.phone),
      preferredDoctor:
        typeof before.preferredDoctor === "number"
          ? before.preferredDoctor
          : undefined,
      memo: text(before.memo) || undefined,
    }
  })
}

/**
 * 감사 로그 한 줄(PRD 13-3·18장, F032): 시각·계정·볼 때의 역할·행위·글 id. 글 내용·전화번호 해시는 넣지 않는다.
 * action 을 비우면 1차의 상세(마스킹) 열람이다. actor 가 "author" 면 계정 없이 행위만 남긴다(작성자 수정·삭제).
 * req 를 넘기면 부르는 쪽 트랜잭션 안에서 남긴다
 */
export async function writeAudit(
  payload: Payload,
  entry: {
    actor: AuditActor | "author"
    action?: IntakeAuditAction
    /** 글의 내부 id. 지운 글·전체 삭제 기록은 비운다 */
    request?: number | null
    /** 글 삭제·전체 삭제에서 지운 글 수 */
    itemCount?: number
    req?: TransactionReq
  },
): Promise<void> {
  const { actor, action, request = null, itemCount, req } = entry
  const who =
    actor === "author"
      ? {}
      : {
          actor: actor.id,
          actorName: actor.name ?? "",
          actorEmail: actor.email ?? "",
          actorRole: staffRoles.includes(actor.role as StaffRole)
            ? (actor.role as StaffRole)
            : undefined,
        }
  await payload.create({
    collection: "audit-logs",
    overrideAccess: true,
    depth: 0,
    req,
    data: {
      occurredAt: new Date().toISOString(),
      ...who,
      action,
      request,
      itemCount,
    },
  })
}

/** 조건으로 여러 건 지우기. Payload 는 문서별 실패를 던지지 않고 errors 에 모으므로, 하나라도 실패하면 던져 트랜잭션을 되돌린다 */
async function deleteWhere(
  payload: Payload,
  collection: CollectionSlug,
  where: Where,
  req: TransactionReq,
): Promise<void> {
  const { errors } = await payload.delete({
    collection,
    where,
    overrideAccess: true,
    depth: 0,
    req,
  })
  if (errors.length > 0) {
    // Payload 의 문서별 실패는 일반 객체다. 공개해도 되는 메시지(isPublic)만 원인으로 남긴다
    const [first] = errors
    throw new Error(`${collection} ${errors.length}건을 지우지 못했습니다.`, {
      cause: new Error(
        first.isPublic ? first.message : "문서별 삭제 실패(사유 비공개)",
      ),
    })
  }
}

// ---------------------------------------------------------------------------
// 접수 글 지우기(사용자 요청 2026-11-16). 부르는 쪽이 원장·관리자인지 먼저 본다(staff-access.ts canDeleteIntake).
// 글과 그 수정 이력(고치기 전 개인정보), 그 글의 비밀번호 시도 기록을 한 트랜잭션으로 지우고 감사 로그에 건수를 남긴다.
// 기록이 실패하면 아무것도 지우지 않는다. 예전 열람 기록은 글 연결만 비고(ON DELETE SET NULL) 남는다.
// 초진접수 공지(notices)는 지우지 않는다.
// ---------------------------------------------------------------------------

/** 한 번에 고를 수 있는 글 수(목록 한 쪽보다 넉넉하게) */
export const DELETE_SELECTED_MAX = 100

/**
 * 고른 글들을 지운다(상세의 글 삭제는 한 건, 목록의 선택 삭제는 여러 건). 지운 글 수를 돌려준다.
 * 이미 지워진 글은 건너뛰고, 하나도 없으면 0 이고 기록도 남기지 않는다.
 * actor 가 "author" 면 작성자 본인 삭제다(공개 게시판, 비밀번호 확인 뒤 requests.ts). 계정이 없어 "작성자 삭제"로만 남긴다
 */
export async function deleteIntakeRequests(
  payload: Payload,
  publicIds: readonly PublicId[],
  actor: AuditActor | "author",
): Promise<number> {
  const unique = [...new Set(publicIds)]
  if (unique.length === 0) return 0
  return withTransaction(payload, async (req) => {
    // 글 행을 먼저 잠그고, 잠근 결과로 지울 글과 건수를 정한다(2026-11-16 리뷰).
    // - 작성자 수정(requests.ts)은 같은 행을 잡고 이력을 넣으므로, 잠그지 않으면 고치기 전 내용이 남을 수 있다
    // - 같은 글을 동시에 지우면 늦은 쪽은 잠금을 기다린 뒤 0건을 보고 기록도 남기지 않는다
    // - id 순서로 잠가 전체 삭제와 겹쳐도 교착이 생기지 않는다
    const db = await transactionDb(payload, req)
    const locked = await db.execute(sql`
      SELECT id, public_id FROM intake_requests
      WHERE public_id IN (${sql.join(
        unique.map((publicId) => sql`${publicId}`),
        sql`, `,
      )})
      ORDER BY id FOR UPDATE`)
    const rows = locked.rows as { id: number | string; public_id: string }[]
    if (rows.length === 0) return 0
    await writeAudit(payload, {
      actor,
      action: actor === "author" ? "author-delete" : "delete",
      itemCount: rows.length,
      req,
    })
    const ids = rows.map((row) => Number(row.id))
    await deleteWhere(
      payload,
      "intake-request-revisions",
      { request: { in: ids } },
      req,
    )
    // 비밀번호 시도 기록(password-check.ts 의 키 모양). Payload 의 like 는 부분 일치라
    // (publicId 의 _ 도 와일드카드) 정확한 키·접두사로 SQL 로 지운다
    const keyMatches = rows.flatMap(({ public_id: publicId }) => [
      sql`key = ${postRateLimitKey(publicId)}`,
      sql`starts_with(key, ${rateLimitKeyPrefix(publicId)})`,
    ])
    await db.execute(
      sql`DELETE FROM intake_rate_limits WHERE ${sql.join(keyMatches, sql` OR `)}`,
    )
    await deleteWhere(payload, "intake-requests", { id: { in: ids } }, req)
    return rows.length
  })
}

/** 글 하나를 지운다(상세의 글 삭제). 글이 없으면 false */
export async function deleteIntakeRequest(
  payload: Payload,
  publicId: PublicId,
  actor: AuditActor,
): Promise<boolean> {
  return (await deleteIntakeRequests(payload, [publicId], actor)) > 0
}

export type DeleteAllResult =
  { ok: true; deleted: number } | { ok: false; reason: "open" }

/**
 * 접수 글 전체를 지운다. 접수가 마감된 상태에서만 한다(Creatorlink 처럼 마감 → 처리 → 전체 삭제 → 다시 열기).
 * 마감 여부는 지우는 트랜잭션 안에서 설정 행을 잠근 뒤 읽는다(같은 순간의 "접수 열기"는 이 트랜잭션이 끝난 뒤에 저장된다).
 * 새 글 제출 창 기록("submit-")은 IP 기준이라 남긴다
 */
export async function deleteAllIntakeRequests(
  payload: Payload,
  actor: AuditActor,
): Promise<DeleteAllResult> {
  return withTransaction(payload, async (req) => {
    const db = await transactionDb(payload, req)
    await db.execute(sql`SELECT id FROM intake_settings FOR UPDATE`)
    const settings = await payload.findGlobal({
      slug: "intake-settings",
      depth: 0,
      overrideAccess: true,
      req,
    })
    if (settings.isOpen !== false) return { ok: false, reason: "open" }
    // 글 행을 모두 id 순서로 잠근 뒤(글 하나 지우기와 같은 이유·같은 순서) 잠근 수로 기록한다
    const locked = await db.execute(
      sql`SELECT id FROM intake_requests ORDER BY id FOR UPDATE`,
    )
    const totalDocs = locked.rows.length
    await writeAudit(payload, {
      actor,
      action: "bulk-delete",
      itemCount: totalDocs,
      req,
    })
    const all = { id: { exists: true } }
    await deleteWhere(payload, "intake-request-revisions", all, req)
    await db.execute(
      sql`DELETE FROM intake_rate_limits WHERE NOT starts_with(key, 'submit-')`,
    )
    await deleteWhere(payload, "intake-requests", all, req)
    return { ok: true, deleted: totalDocs }
  })
}
