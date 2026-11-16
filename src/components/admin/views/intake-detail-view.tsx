import { notFound } from "next/navigation"
import type { AdminViewServerProps } from "payload"

import { canDeleteIntake } from "@/collections/staff-access"
import { AdminIntakeDetail } from "@/components/admin/intake-detail"
import { getDoctors } from "@/lib/content/queries"
import { isValidPublicId } from "@/lib/ids"
import {
  getAdminDetail,
  getAdminRaw,
  getAdminRevisions,
  recordIntakeView,
  type IntakeAuditAction,
} from "@/lib/intake/admin"
import { requireActiveStaff, StaffViewTemplate } from "./staff-view"

// 초진접수 상세(PRD 11-2, 17-2): /admin/intake/{publicId}. 기본은 마스킹이고, 서버가 복호화하는 것은 두 경우뿐이다.
// - ?view=raw: 원문 보기(이름·생년월일(예전 글은 주민번호 앞 7자리)·전화번호·기타 특이사항)
// - ?view=revisions: 작성자 수정 이력 보기(수정마다 그 전 내용, 2차)
// 화면을 열 때마다 감사 로그 한 줄을 남긴다(PRD 13-3). 원문·수정 이력은 행위(raw-view·revision-view)와 함께 먼저 남기고,
// 기록이 실패하면 복호화하지 않고 오류 화면이 된다(PRD 18장). 접수 글 내용은 고치지 않는다.
// 원장·관리자는 글을 지울 수 있다(사용자 요청 2026-11-16, intake-delete.tsx).
// 병원 답변 쓰기·지우기(답변완료·답변대기)는 상세 아래 답변 상자가 한다(intake-reply.tsx).
const actionOf = (view: unknown): IntakeAuditAction | undefined =>
  view === "raw"
    ? "raw-view"
    : view === "revisions"
      ? "revision-view"
      : undefined

export async function IntakeDetailView(props: AdminViewServerProps) {
  const { payload, user } = requireActiveStaff(props)
  const segments = props.params?.segments
  const publicId = Array.isArray(segments) ? segments[1] : undefined
  if (!publicId || !isValidPublicId(publicId)) notFound()

  const found = await getAdminDetail(payload, publicId)
  if (!found) notFound()
  // 수정 이력은 작성자가 고친 글에만 있다
  const action = actionOf(props.searchParams?.view)
  const view =
    action === "revision-view" && !found.detail.isEditedByAuthor
      ? undefined
      : action
  await recordIntakeView(
    payload,
    {
      id: Number(user.id),
      name: typeof user.name === "string" ? user.name : null,
      email: user.email,
      role: typeof user.role === "string" ? user.role : null,
    },
    found.requestId,
    view,
  )

  const [doctors, raw, revisions] = await Promise.all([
    getDoctors(),
    view === "raw-view" ? getAdminRaw(payload, publicId) : undefined,
    view === "revision-view"
      ? getAdminRevisions(payload, found.requestId)
      : undefined,
  ])

  const base = `/admin/intake/${publicId}`
  return (
    <StaffViewTemplate props={props}>
      <AdminIntakeDetail
        detail={found.detail}
        doctors={doctors}
        listHref="/admin"
        raw={raw}
        rawHref={`${base}?view=raw`}
        maskedHref={base}
        revisions={revisions}
        revisionsHref={
          found.detail.isEditedByAuthor ? `${base}?view=revisions` : undefined
        }
        canDelete={canDeleteIntake(user)}
      />
    </StaffViewTemplate>
  )
}
