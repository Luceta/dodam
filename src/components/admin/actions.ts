"use server"

import { headers } from "next/headers"

import { isActiveStaff } from "@/collections/staff-access"
import { getIntakePayload } from "@/lib/intake/access"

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
