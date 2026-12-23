import "server-only"

import { sql } from "@payloadcms/db-postgres"

import { transactionDb, withTransaction } from "../db-transaction"
import { getIntakePayload } from "./access"
import { deleteIntakeRequests } from "./admin"
import {
  createPublicId,
  decryptField,
  encryptField,
  hashBirthDate,
  hashPassword,
  hashPhone,
  hashPhoneLast4,
} from "./protect"
import type {
  AuthorIntakeLockedView,
  AuthorIntakeView,
  EncryptedText,
  PublicId,
  PublicIntakeListItem,
} from "./types"
import type { IntakeInput } from "./validate"
import { isoDateTime } from "../kst"

// 초진 접수 글 저장·공개 목록 조회(PRD 12-1, 13-1, 13-2). 검사를 마친 서버 코드만 부른다.
// 접수 컬렉션은 access 가 전부 false 라 Local API 를 overrideAccess: true 로 부른다.
// 응답에는 DB id·비밀번호 해시·전화번호 해시·멱등 키를 담지 않는다. 결과는 캐시하지 않는다.

/** "홍길동" → "홍**". 이름 첫 글자만 남긴다(마스킹 규칙은 확인 필요 10번) */
export function maskName(name: string): string {
  const [first = ""] = Array.from(name.trim())
  return `${first}${"*".repeat(Math.max(Array.from(name.trim()).length - 1, 1))}`
}

/**
 * 새 글을 저장한다. 같은 멱등 키가 이미 있으면 새로 만들지 않는다(중복 제출 방지).
 * 같은 전화번호의 글이 있으면 거부하지 않고 중복 의심으로 표시한다(잠정, PRD 13-2).
 */
export async function createIntakeRequest(
  input: IntakeInput & { password: string },
  now: Date,
): Promise<{ created: boolean }> {
  const payload = await getIntakePayload()
  const existing = await payload.find({
    collection: "intake-requests",
    where: { submissionKey: { equals: input.submissionKey } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    select: { id: true },
  })
  if (existing.docs.length > 0) return { created: false }

  const phoneHash = hashPhone(input.phone)
  const samePhone = await payload.count({
    collection: "intake-requests",
    where: { phoneHash: { equals: phoneHash } },
    overrideAccess: true,
  })

  try {
    await payload.create({
      collection: "intake-requests",
      overrideAccess: true,
      depth: 0,
      data: {
        publicId: createPublicId(),
        title: input.title,
        isSecret: input.isSecret,
        passwordHash: await hashPassword(input.password),
        receivedAt: now.toISOString(),
        name: encryptField(input.name),
        residentIdFront7: encryptField(input.residentIdFront7),
        phone: encryptField(input.phone),
        phoneHash,
        phoneLast4Hash: hashPhoneLast4(input.phone),
        birthDateHash: hashBirthDate(input.residentIdFront7),
        preferredDoctor: input.preferredDoctor ?? null,
        memo: input.memo ? encryptField(input.memo) : null,
        consentAgreed: true,
        consentAt: now.toISOString(),
        consentVersion: input.consentVersion,
        status: "waiting",
        isDuplicateSuspect: samePhone.totalDocs > 0,
        submissionKey: input.submissionKey,
        editCount: 0,
      },
    })
  } catch (error) {
    // 같은 키로 거의 동시에 두 번 들어온 경우 유니크 인덱스가 막는다. 그때는 이미 저장된 것으로 본다
    const again = await payload.count({
      collection: "intake-requests",
      where: { submissionKey: { equals: input.submissionKey } },
      overrideAccess: true,
    })
    if (again.totalDocs > 0) return { created: false }
    throw new Error("접수 글을 저장하지 못했습니다.", { cause: error })
  }
  return { created: true }
}

/** 공개 목록 한 쪽. 최신 글이 위다 */
export async function listPublicIntakes(
  page: number,
  pageSize: number,
): Promise<{ items: PublicIntakeListItem[]; totalPages: number }> {
  const payload = await getIntakePayload()
  const result = await payload.find({
    collection: "intake-requests",
    sort: "-receivedAt",
    page,
    limit: pageSize,
    depth: 0,
    overrideAccess: true,
    select: {
      publicId: true,
      title: true,
      name: true,
      receivedAt: true,
      status: true,
      isSecret: true,
    },
  })
  return {
    totalPages: Math.max(1, result.totalPages),
    items: result.docs.map((doc) => ({
      publicId: String(doc.publicId) as PublicId,
      title: String(doc.title),
      // 이름은 복호화해 첫 글자만 남기고 원문은 응답에 담지 않는다
      maskedAuthor: maskName(decryptField(String(doc.name) as EncryptedText)),
      receivedAt: isoDateTime(new Date(String(doc.receivedAt)).toISOString()),
      status: doc.status === "answered" ? "answered" : "waiting",
      isSecret: doc.isSecret !== false,
    })),
  }
}

// ---------------------------------------------------------------------------
// 작성자 본인 글(PRD 11-1 글 보기·수정). 부르는 쪽이 비밀번호 확인 또는 열람 토큰을 먼저 검사한다.
// ---------------------------------------------------------------------------

async function findDoc(publicId: string) {
  const payload = await getIntakePayload()
  const { docs } = await payload.find({
    collection: "intake-requests",
    where: { publicId: { equals: publicId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return { payload, doc: docs[0] }
}

/**
 * 1단계(비밀번호 확인 전): 제목·상태. 글이 없으면 undefined.
 * 비밀글이 아니면 희망 의사·기타 특이사항·병원 답변도 누구나 본다(공개글 목록 펼침).
 * 이름·생년월일·전화번호는 비밀글 여부와 관계없이 넣지 않는다.
 */
export async function getLockedView(
  publicId: PublicId,
): Promise<AuthorIntakeLockedView | undefined> {
  const { doc } = await findDoc(publicId)
  if (!doc) return undefined
  const isSecret = doc.isSecret !== false
  const base = {
    publicId,
    title: String(doc.title),
    status: doc.status === "answered" ? "answered" : "waiting",
    isSecret,
  } as const
  if (isSecret) return base
  // 공개글은 목록에서 펼쳐 누구나 본다(사용자 결정 2026-11-16): 희망 의사·기타 특이사항·병원 답변.
  // 이름·생년월일·전화번호는 공개글이어도 담지 않는다
  return {
    ...base,
    memo: doc.memo
      ? decryptField(String(doc.memo) as EncryptedText)
      : undefined,
    preferredDoctor:
      typeof doc.preferredDoctor === "number" ? doc.preferredDoctor : undefined,
    reply:
      doc.replyBody && doc.repliedAt
        ? {
            body: decryptField(String(doc.replyBody) as EncryptedText),
            repliedAt: isoDateTime(
              new Date(String(doc.repliedAt)).toISOString(),
            ),
          }
        : undefined,
  }
}

/**
 * 저장된 희망 의사(진료실 번호)만. 수정 저장 검증이 "그 사이 마감된 진료실을 그대로 두는 것"을 받으려고 쓴다
 * (진료실별 접수 마감, 사용자 결정 2026-12-22). 복호화하지 않는다. 글이 없거나 상관없음이면 undefined
 */
export async function getStoredPreferredDoctor(
  publicId: PublicId,
): Promise<number | undefined> {
  const { doc } = await findDoc(publicId)
  return typeof doc?.preferredDoctor === "number"
    ? doc.preferredDoctor
    : undefined
}

/** 2단계(비밀번호 확인 뒤): 복호화한 본인 글. 비밀번호 확인·수정 저장 Server Action 결과에만 담는다 */
export async function getAuthorView(
  publicId: PublicId,
): Promise<AuthorIntakeView | undefined> {
  const { doc } = await findDoc(publicId)
  return doc ? toAuthorView(publicId, doc) : undefined
}

function toAuthorView(
  publicId: PublicId,
  doc: Record<string, unknown>,
): AuthorIntakeView {
  const decrypt = (value: unknown) =>
    value ? decryptField(String(value) as EncryptedText) : undefined
  return {
    publicId,
    title: String(doc.title),
    status: doc.status === "answered" ? "answered" : "waiting",
    receivedAt: isoDateTime(new Date(String(doc.receivedAt)).toISOString()),
    name: decrypt(doc.name) ?? "",
    residentIdFront7: decrypt(doc.residentIdFront7) ?? "",
    phone: decrypt(doc.phone) ?? "",
    preferredDoctor:
      typeof doc.preferredDoctor === "number" ? doc.preferredDoctor : undefined,
    memo: decrypt(doc.memo),
    editedAt: doc.editedAt
      ? isoDateTime(new Date(String(doc.editedAt)).toISOString())
      : undefined,
    editCount: Number(doc.editCount ?? 0),
    isSecret: doc.isSecret !== false,
    // 병원 답변은 비밀글 여부와 상관없이 비밀번호를 확인한 작성자에게만 보인다(개인정보가 들어갈 수 있다)
    reply:
      doc.replyBody && doc.repliedAt
        ? {
            body: decrypt(doc.replyBody) ?? "",
            repliedAt: isoDateTime(
              new Date(String(doc.repliedAt)).toISOString(),
            ),
          }
        : undefined,
  }
}

export type UpdateResult = "saved" | "missing" | "conflict"

/**
 * 작성자 수정(PRD 13-2). 마감 여부와 관계없다. 수정 전 내용은 합쳐 암호화해 수정 이력에 남긴다.
 * 전화번호가 바뀌면 phoneHash 와 중복 의심을 다시 계산한다(다른 글 기준). 뒷자리·생년월일 찾기 해시도 다시 만든다.
 *
 * 동시 수정: 폼을 열 때의 editCount(expectedEditCount)와 지금 값이 같을 때만 저장한다.
 * 한 트랜잭션 안에서 먼저 "edit_count = 기대값" 조건의 UPDATE 로 행을 선점하고(그동안 다른 저장은 기다린다),
 * 수정 이력과 본문 업데이트를 같은 트랜잭션에 묶는다. 선점에 실패하면 아무것도 바꾸지 않고 "conflict"다.
 */
export async function updateIntakeRequest(
  publicId: PublicId,
  input: IntakeInput,
  now: Date,
  expectedEditCount: number,
): Promise<UpdateResult> {
  const payload = await getIntakePayload()
  // 선점에 실패하면 { ok: false } 로 되돌리고(아무것도 바꾸지 않음), 트랜잭션 밖에서 글이 있는지 본다
  const result = await withTransaction(payload, async (req) => {
    const db = await transactionDb(payload, req)
    const claimed = await db.execute(sql`
      UPDATE intake_requests SET edit_count = edit_count + 1
      WHERE public_id = ${publicId} AND edit_count = ${expectedEditCount}
      RETURNING id`)
    if (claimed.rows.length === 0) return { ok: false as const }

    const { docs } = await payload.find({
      collection: "intake-requests",
      where: { publicId: { equals: publicId } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const doc = docs[0]
    const before = toAuthorView(publicId, doc)

    await payload.create({
      collection: "intake-request-revisions",
      overrideAccess: true,
      depth: 0,
      req,
      data: {
        request: doc.id,
        editedAt: now.toISOString(),
        previousContent: encryptField(
          JSON.stringify({
            title: before.title,
            name: before.name,
            residentIdFront7: before.residentIdFront7,
            phone: before.phone,
            preferredDoctor: before.preferredDoctor ?? null,
            memo: before.memo ?? null,
          }),
        ),
      },
    })

    const phoneHash = hashPhone(input.phone)
    const samePhone = await payload.count({
      collection: "intake-requests",
      where: {
        and: [
          { phoneHash: { equals: phoneHash } },
          { publicId: { not_equals: publicId } },
        ],
      },
      overrideAccess: true,
      req,
    })

    // editCount 는 위 선점 UPDATE 에서 이미 1 올렸다
    await payload.update({
      collection: "intake-requests",
      id: doc.id,
      overrideAccess: true,
      depth: 0,
      req,
      data: {
        title: input.title,
        isSecret: input.isSecret,
        name: encryptField(input.name),
        residentIdFront7: encryptField(input.residentIdFront7),
        phone: encryptField(input.phone),
        phoneHash,
        phoneLast4Hash: hashPhoneLast4(input.phone),
        birthDateHash: hashBirthDate(input.residentIdFront7),
        isDuplicateSuspect: samePhone.totalDocs > 0,
        preferredDoctor: input.preferredDoctor ?? null,
        memo: input.memo ? encryptField(input.memo) : null,
        editedAt: now.toISOString(),
      },
    })
    return { ok: true as const }
  })
  if (result.ok) return "saved"
  const { doc } = await findDoc(publicId)
  return doc ? "conflict" : "missing"
}

/**
 * 작성자 본인 삭제(사용자 요청 2026-11-16: Creatorlink 처럼 작성자도 자기 글을 지운다). 부르는 쪽이 수정 저장 권한값
 * (비밀번호 확인 뒤 30분, access.ts isValidEditGrant)을 먼저 확인한다. 마감 여부와 관계없다.
 * 관리자 삭제와 같이 수정 이력·비밀번호 시도 기록도 함께 지우고 감사 로그에 "작성자 삭제"를 남긴다. 글이 없으면 false
 */
export async function deleteOwnIntakeRequest(
  publicId: PublicId,
): Promise<boolean> {
  const payload = await getIntakePayload()
  return (await deleteIntakeRequests(payload, [publicId], "author")) > 0
}
