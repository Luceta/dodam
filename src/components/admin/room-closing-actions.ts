"use server"

import { headers } from "next/headers"
import type { Payload } from "payload"

import { isActiveStaff } from "@/collections/staff-access"
import { logActionError } from "@/lib/action-log"
import { getIntakePayload } from "@/lib/intake/access"

import {
  parseRoomClosedInput,
  parseRoomNoticeInput,
} from "./room-closing-input"

// 진료실별 초진 접수 마감·마감 안내 문구 저장(사용자 결정 2026-12-22). 관리자 초진접수 화면(/admin)의 상자가 부른다.
// 권한은 전체 접수 마감 스위치(actions.ts setIntakeOpen)와 같다: 로그인한 활성 직원이면 역할과 상관없이 쓴다.
// 의료진 컬렉션의 쓰기 규칙은 원장·관리자만이라(StaffMembers access), 활성 직원인지 여기서 확인한 뒤
// 이 두 칸만 overrideAccess 로 저장한다. 다른 칸(이름·사진·약력 등)은 받지도 바꾸지도 않는다.
// 진료실 번호가 있는 원장 문서만 바꾼다(상담진·진료실 없는 문서는 id 를 알아도 거절).
// 저장하면 staff-members 저장 훅이 공개 화면 캐시 태그를 만료한다(revalidate.ts). 입력 문구는 로그에 남기지 않는다.

export type RoomClosingResult = { ok: true } | { ok: false; message: string }

const DENIED = "권한이 없습니다. 다시 로그인해 주세요."
const FAILED = "저장하지 못했습니다. 다시 시도해 주세요."
const GONE = "진료실 원장 정보를 찾지 못했습니다. 화면을 새로 고쳐 주세요."

async function requireStaff() {
  const payload = await getIntakePayload()
  const { user } = await payload.auth({ headers: await headers() })
  return isActiveStaff(user) && user ? { payload, user } : null
}

/** 진료실 번호가 있는 원장 문서인지 */
async function isRoomDoctor(payload: Payload, id: number) {
  const { totalDocs } = await payload.count({
    collection: "staff-members",
    where: {
      and: [
        { id: { equals: id } },
        { kind: { equals: "doctor" } },
        { roomNumber: { exists: true } },
      ],
    },
    overrideAccess: true,
  })
  return totalDocs === 1
}

async function saveRoomFields(
  what: string,
  id: number,
  data: { intakeClosed: boolean } | { intakeClosedNotice: string | null },
): Promise<RoomClosingResult> {
  let auth: Awaited<ReturnType<typeof requireStaff>> = null
  try {
    auth = await requireStaff()
    if (!auth) return { ok: false, message: DENIED }
    const { payload, user } = auth
    if (!(await isRoomDoctor(payload, id))) return { ok: false, message: GONE }
    await payload.update({
      collection: "staff-members",
      id,
      data,
      user,
      overrideAccess: true,
      depth: 0,
    })
    return { ok: true }
  } catch (error) {
    logActionError(auth?.payload, what, error)
    return { ok: false, message: FAILED }
  }
}

/** 접수 마감하기·접수 열기 */
export async function setRoomIntakeClosed(
  input: unknown,
): Promise<RoomClosingResult> {
  const parsed = parseRoomClosedInput(input)
  if (!parsed.ok) return parsed
  return saveRoomFields("진료실 접수 마감 저장", parsed.value.id, {
    intakeClosed: parsed.value.closed,
  })
}

/** 마감 안내 문구 저장(열린 진료실도 미리 써 둘 수 있다). 비우면 null 로 저장한다 */
export async function saveRoomClosedNotice(
  input: unknown,
): Promise<RoomClosingResult> {
  const parsed = parseRoomNoticeInput(input)
  if (!parsed.ok) return parsed
  return saveRoomFields("진료실 마감 안내 문구 저장", parsed.value.id, {
    intakeClosedNotice: parsed.value.notice || null,
  })
}
