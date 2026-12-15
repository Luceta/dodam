"use server"

import { headers } from "next/headers"
import { logActionError } from "@/lib/action-log"
import type { Payload, PayloadRequest } from "payload"

import { isActiveStaff } from "@/collections/staff-access"
import { plainTextToLexical } from "@/lib/content/rich-text"
import { getIntakePayload } from "@/lib/intake/access"

import { isDocId } from "./content-input"
import { parseNoticeInput } from "./intake-notice-input"

// 초진접수 공지 쓰기·고치기·삭제(F021, 어드민 와이어프레임 #notices). 로그인한 활성 직원이면 역할과 상관없이 쓸 수 있다
// (PRD 16장: 초진접수 공지는 원장·관리자·직원, Notices 접근 규칙과 같다). 저장은 로그인한 사람의 권한으로 한다.
// 새 공지는 바로 게시하고 초진 접수 게시판 위쪽에 고정한다(쓰기 창에 게시 상태·고정·게시일 칸이 없다).
// 공개 화면 반영은 notices 저장·삭제 훅이 캐시 태그를 만료해서 한다(revalidate.ts). 접수 글은 건드리지 않는다.
// 결과는 반환값으로만 알린다(화면에 예외를 던지지 않는다).

export type NoticeActionResult = { ok: true } | { ok: false; message: string }

type User = NonNullable<PayloadRequest["user"]>

const DENIED = "권한이 없습니다. 다시 로그인해 주세요."
const FAILED = "저장하지 못했습니다. 다시 시도해 주세요."
const GONE = "이미 지워진 공지입니다. 화면을 새로 고쳐 주세요."

async function requireStaff(): Promise<{
  payload: Payload
  user: User
} | null> {
  const payload = await getIntakePayload()
  const { user } = await payload.auth({ headers: await headers() })
  return isActiveStaff(user) && user ? { payload, user } : null
}

/** 이 화면이 다루는 공지(구분 "초진접수")인지. 다른 구분의 공지는 id 를 알아도 고치거나 지우지 못한다 */
async function isIntakeNotice(payload: Payload, user: User, id: number) {
  const { totalDocs } = await payload.count({
    collection: "notices",
    where: {
      and: [{ id: { equals: id } }, { category: { equals: "intake" } }],
    },
    overrideAccess: false,
    user,
  })
  return totalDocs === 1
}

export async function saveIntakeNotice(
  input: unknown,
): Promise<NoticeActionResult> {
  let auth: Awaited<ReturnType<typeof requireStaff>> = null
  try {
    auth = await requireStaff()
    if (!auth) return { ok: false, message: DENIED }
    const parsed = parseNoticeInput(input)
    if (!parsed.ok) return { ok: false, message: parsed.message }
    const { payload, user } = auth
    const { id, title, body } = parsed.value
    // 내용이 비면 null 로 저장한다. 나중에 고치기로 내용을 넣으면 그때 채운다(읽을 때 null 은 빈 내용)
    const data = { title, body: body ? plainTextToLexical(body) : null }
    if (id === undefined) {
      await payload.create({
        collection: "notices",
        data: {
          ...data,
          category: "intake",
          isPinned: true,
          status: "published",
          publishedAt: new Date().toISOString(),
        },
        overrideAccess: false,
        user,
        depth: 0,
      })
      return { ok: true }
    }
    if (!(await isIntakeNotice(payload, user, id))) {
      return { ok: false, message: GONE }
    }
    await payload.update({
      collection: "notices",
      id,
      data,
      overrideAccess: false,
      user,
      depth: 0,
    })
    return { ok: true }
  } catch (error) {
    logActionError(auth?.payload, "초진접수 공지 저장", error)
    return { ok: false, message: FAILED }
  }
}

export async function deleteIntakeNotice(
  id: unknown,
): Promise<NoticeActionResult> {
  let auth: Awaited<ReturnType<typeof requireStaff>> = null
  try {
    auth = await requireStaff()
    if (!auth) return { ok: false, message: DENIED }
    if (!isDocId(id)) return { ok: false, message: "입력값을 확인해 주세요." }
    const { payload, user } = auth
    if (!(await isIntakeNotice(payload, user, id))) {
      return { ok: false, message: GONE }
    }
    await payload.delete({
      collection: "notices",
      id,
      overrideAccess: false,
      user,
      depth: 0,
    })
    return { ok: true }
  } catch (error) {
    logActionError(auth?.payload, "초진접수 공지 삭제", error)
    return { ok: false, message: "지우지 못했습니다. 다시 시도해 주세요." }
  }
}
