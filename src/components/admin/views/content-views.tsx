import type { AdminViewServerProps } from "payload"

import { AdminContentCounselors } from "@/components/admin/content-counselors"
import { AdminContentDoctors } from "@/components/admin/content-doctors"
import {
  adminCounselors,
  adminDoctors,
  adminFacilityZones,
  adminFaqs,
  adminIntakeNoticeDraft,
  adminIntakeNotices,
} from "@/components/admin/content-dummy"
import { AdminContentFacilities } from "@/components/admin/content-facilities"
import { AdminContentFaq } from "@/components/admin/content-faq"
import {
  AdminContentIntake,
  AdminIntakeNoticeDialog,
} from "@/components/admin/content-intake"
import { adminIntakeItems } from "@/components/admin/intake-dummy"
import { staffMembers } from "@/lib/content/data/staff-members"
import { requireActiveStaff, StaffViewTemplate } from "./staff-view"

// 2차 어드민 화면(ROADMAP Task 020·021): 화면 모양만 더미 데이터로 관리자 안에 연결했다.
// 저장·추가·삭제 같은 동작과 실제 데이터 조회는 아직 없다(Task 024·026). 로그인·isActive 검사는 1차 화면과 같다.

const doctors = staffMembers.filter((member) => member.kind === "doctor")

// /admin/intake-next: 2차 초진접수 화면. 첫 화면(/admin)은 실제 접수 글을 보여 주는 1차 화면이라 그대로 둔다
export function ContentIntakeView(props: AdminViewServerProps) {
  requireActiveStaff(props)
  return (
    <StaffViewTemplate props={props}>
      <div className="flex flex-col gap-16">
        <AdminContentIntake
          items={adminIntakeItems}
          doctors={doctors}
          notices={adminIntakeNotices}
        />
        {/* 공지 쓰기 창의 열린 상태. 열고 닫는 동작이 붙기 전이라 화면 아래에 펼쳐 둔다 */}
        <AdminIntakeNoticeDialog
          title={adminIntakeNoticeDraft.title}
          body={adminIntakeNoticeDraft.body}
        />
      </div>
    </StaffViewTemplate>
  )
}

// /admin/facilities
export function ContentFacilitiesView(props: AdminViewServerProps) {
  requireActiveStaff(props)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentFacilities
        zones={adminFacilityZones}
        openZone="clinicRoom"
      />
    </StaffViewTemplate>
  )
}

// /admin/doctors
export function ContentDoctorsView(props: AdminViewServerProps) {
  requireActiveStaff(props)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentDoctors doctors={adminDoctors} />
    </StaffViewTemplate>
  )
}

// /admin/counselors
export function ContentCounselorsView(props: AdminViewServerProps) {
  requireActiveStaff(props)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentCounselors counselors={adminCounselors} />
    </StaffViewTemplate>
  )
}

// /admin/faq
export function ContentFaqView(props: AdminViewServerProps) {
  requireActiveStaff(props)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentFaq faqs={adminFaqs} />
    </StaffViewTemplate>
  )
}
