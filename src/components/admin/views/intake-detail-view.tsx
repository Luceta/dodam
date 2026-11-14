import { notFound } from "next/navigation"
import type { AdminViewServerProps } from "payload"

import { AdminIntakeDetail } from "@/components/admin/intake-detail"
import { getDoctors } from "@/lib/content/queries"
import { isValidPublicId } from "@/lib/ids"
import {
  getAdminDetail,
  getAdminRaw,
  recordIntakeView,
} from "@/lib/intake/admin"
import { requireActiveStaff, StaffViewTemplate } from "./staff-view"

// 초진접수 상세(PRD 11-2): /admin/intake/{publicId}. 기본은 마스킹, ?view=raw 일 때만 서버가 복호화한다.
// 화면을 열 때마다 열람 기록 한 줄(시각·계정 id·글 id)을 남긴다(PRD 13-3). 접수 글 내용의 수정·삭제는 없다.
// 병원 답변 쓰기·지우기(답변완료·답변대기)는 상세 아래 답변 상자가 한다(intake-reply.tsx).
export async function IntakeDetailView(props: AdminViewServerProps) {
  const { payload, user } = requireActiveStaff(props)
  const segments = props.params?.segments
  const publicId = Array.isArray(segments) ? segments[1] : undefined
  if (!publicId || !isValidPublicId(publicId)) notFound()

  const found = await getAdminDetail(payload, publicId)
  if (!found) notFound()
  await recordIntakeView(
    payload,
    {
      id: Number(user.id),
      name: typeof user.name === "string" ? user.name : null,
      email: user.email,
    },
    found.requestId,
  )

  const showRaw = props.searchParams?.view === "raw"
  const [doctors, raw] = await Promise.all([
    getDoctors(),
    showRaw ? getAdminRaw(payload, publicId) : undefined,
  ])

  return (
    <StaffViewTemplate props={props}>
      <AdminIntakeDetail
        detail={found.detail}
        doctors={doctors}
        listHref="/admin"
        raw={raw}
        rawHref={`/admin/intake/${publicId}?view=raw`}
        maskedHref={`/admin/intake/${publicId}`}
      />
    </StaffViewTemplate>
  )
}
