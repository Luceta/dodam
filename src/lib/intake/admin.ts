import "server-only"

import type { Payload } from "payload"

import { isoDateTime } from "../kst"
import { decryptField } from "./protect"
import type {
  AdminIntakeDetail,
  AdminIntakeListItem,
  AdminIntakeRawContent,
  EncryptedText,
  PublicId,
} from "./types"

// 1차 어드민 초진접수 조회(PRD 11-2, 13-3). 부르는 쪽(커스텀 뷰)이 로그인·isActive 를 먼저 검사한다.
// 목록·상세는 마스킹 값만 담고, 원문은 getAdminRaw 를 부를 때만 복호화한다. 결과는 캐시하지 않는다.
// 마스킹 규칙은 확인 필요 10번이라 PRD 예시 모양(홍*, 010-****-1234)만 따른다.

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

/** 접수 일시 순(먼저 온 글이 위) 한 쪽 */
export async function listAdminIntakes(
  payload: Payload,
  page: number,
  pageSize: number,
): Promise<{ items: AdminIntakeListItem[]; totalPages: number }> {
  const result = await payload.find({
    collection: "intake-requests",
    sort: "receivedAt",
    page,
    limit: pageSize,
    depth: 0,
    overrideAccess: true,
  })
  return {
    totalPages: Math.max(1, result.totalPages),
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
      isDuplicateSuspect: doc.isDuplicateSuspect === true,
      isEditedByAuthor: Number(doc.editCount ?? 0) > 0,
    })),
  }
}

async function findRequest(payload: Payload, publicId: PublicId) {
  const { docs } = await payload.find({
    collection: "intake-requests",
    where: { publicId: { equals: publicId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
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
      maskedName: maskAdminName(decrypt(doc.name)),
      maskedResidentIdFront7: "******-*",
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
    },
  }
}

/** 원문 보기: 이 응답에만 복호화한 값을 담는다 */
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

/** 상세 열람 한 줄 기록(PRD 13-3, F032 1차): 시각·계정 id·글 id 만. 글 내용·전화번호 해시는 넣지 않는다 */
export async function recordIntakeView(
  payload: Payload,
  actor: { id: number; name?: string | null; email?: string | null },
  requestId: number,
) {
  await payload.create({
    collection: "audit-logs",
    overrideAccess: true,
    depth: 0,
    data: {
      occurredAt: new Date().toISOString(),
      actor: actor.id,
      actorName: actor.name ?? "",
      actorEmail: actor.email ?? "",
      request: requestId,
    },
  })
}
