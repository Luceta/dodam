import { redirect } from "next/navigation"
import type { AdminViewServerProps } from "payload"

import { AdminContentBanners } from "@/components/admin/content-banners"
import { AdminContentCounselors } from "@/components/admin/content-counselors"
import {
  loadAdminBanners,
  loadAdminBooks,
  loadAdminClinicHours,
  loadAdminCounselors,
  loadAdminDoctors,
  loadAdminFacilityZones,
  loadAdminFaqs,
  loadAdminHomeHero,
  loadAdminPrograms,
} from "@/components/admin/content-data"
import { AdminContentDoctors } from "@/components/admin/content-doctors"
import { AdminContentFacilities } from "@/components/admin/content-facilities"
import { AdminContentFaq } from "@/components/admin/content-faq"
import { AdminContentHome } from "@/components/admin/content-home"
import { AdminContentHours } from "@/components/admin/content-hours"
import { AdminContentPrograms } from "@/components/admin/content-programs"
import { ContentHeader } from "@/components/admin/content-shared"
import { IntakeNoticeBox } from "@/components/admin/intake-notice-box"
import { loadAdminIntakeNotices } from "@/components/admin/intake-notice-data"
import {
  canUseContentScreen,
  type ContentScreen,
} from "@/components/admin/content-roles"
import { requireActiveStaff, StaffViewTemplate } from "./staff-view"

// 2차 어드민 화면(ROADMAP Task 020·021·024).
// - 홈 첫 화면(홈 사진 캐러셀 포함)·진료시간·내부시설·의료진·상담진·치료 프로그램·자주 묻는 질문: Payload 에서 읽은 값을 보여 준다(Task 024-1, 캐시하지 않음, content-data.ts).
//   로그인·isActive 다음에 화면별 역할(content-roles.ts, PRD 16장)을 서버에서 확인한다. 주소를 직접 입력해도 막히고,
//   역할이 맞지 않는 활성 직원은 1차 원장 전용 화면처럼 첫 화면(/admin)으로 보낸다. 내부시설 동작은 Task 024-2(content-facilities.tsx).
// - 초진접수 화면은 관리자 첫 화면(/admin)이다(views/intake-list-view.tsx).

function requireContentScreen(
  props: AdminViewServerProps,
  screen: ContentScreen,
) {
  const auth = requireActiveStaff(props)
  if (!canUseContentScreen(auth.user, screen)) redirect("/admin")
  return auth
}

// /admin/notices: 일반 공지 쓰기·고치기·삭제(사용자 요청 2026-12-23). 초진접수 공지와 같은 상자를 구분만 바꿔 쓴다.
// 공지는 초진접수 공지처럼 활성 직원이면 역할과 상관없이 쓸 수 있다(Notices 접근 규칙 activeStaffOnly). 저장 버튼은 없고 상자 안에서 바로 올린다
export async function ContentNoticesView(props: AdminViewServerProps) {
  const { payload, user } = requireActiveStaff(props)
  const notices = await loadAdminIntakeNotices(payload, user, "general")
  return (
    <StaffViewTemplate props={props}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <ContentHeader title="공지사항" save={null} />
          <p className="text-label text-muted-foreground">
            홈 &quot;도담 소식&quot; 첫 칸(가장 최근 1개)과 초진 접수 게시판
            위쪽(최근 3개)에 보입니다. 초진 접수 안내는 초진접수 화면의 공지에
            쓰세요.
          </p>
        </div>
        <IntakeNoticeBox notices={notices} category="general" />
      </div>
    </StaffViewTemplate>
  )
}

// /admin/home: 역할은 content-roles.ts 표를 따른다(아래 화면도 같다)
export async function ContentHomeView(props: AdminViewServerProps) {
  const { payload, user } = requireContentScreen(props, "home")
  const [hero, banners] = await Promise.all([
    loadAdminHomeHero(payload, user),
    loadAdminBanners(payload, user),
  ])
  // 위: 제목·설명, 아래: 홈 사진 캐러셀(content-banners.tsx). 저장 버튼은 영역마다 따로다
  return (
    <StaffViewTemplate props={props}>
      <div className="flex flex-col gap-12">
        <AdminContentHome hero={hero} />
        <AdminContentBanners banners={banners} />
      </div>
    </StaffViewTemplate>
  )
}

// /admin/hours
export async function ContentHoursView(props: AdminViewServerProps) {
  const { payload, user } = requireContentScreen(props, "hours")
  const days = await loadAdminClinicHours(payload, user)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentHours days={days} />
    </StaffViewTemplate>
  )
}

// /admin/facilities
export async function ContentFacilitiesView(props: AdminViewServerProps) {
  const { payload, user } = requireContentScreen(props, "facilities")
  const zones = await loadAdminFacilityZones(payload, user)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentFacilities zones={zones} />
    </StaffViewTemplate>
  )
}

// /admin/doctors
export async function ContentDoctorsView(props: AdminViewServerProps) {
  const { payload, user } = requireContentScreen(props, "doctors")
  const [doctors, books] = await Promise.all([
    loadAdminDoctors(payload, user),
    loadAdminBooks(payload, user),
  ])
  // 역서 표지는 원장 줄마다 그 원장의 책으로 보여 준다(content-doctors.tsx)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentDoctors doctors={doctors} books={books} />
    </StaffViewTemplate>
  )
}

// /admin/counselors
export async function ContentCounselorsView(props: AdminViewServerProps) {
  const { payload, user } = requireContentScreen(props, "counselors")
  const counselors = await loadAdminCounselors(payload, user)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentCounselors counselors={counselors} />
    </StaffViewTemplate>
  )
}

// /admin/programs
export async function ContentProgramsView(props: AdminViewServerProps) {
  const { payload, user } = requireContentScreen(props, "programs")
  const programs = await loadAdminPrograms(payload, user)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentPrograms programs={programs} />
    </StaffViewTemplate>
  )
}

// /admin/faq
export async function ContentFaqView(props: AdminViewServerProps) {
  const { payload, user } = requireContentScreen(props, "faq")
  const faqs = await loadAdminFaqs(payload, user)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentFaq faqs={faqs} />
    </StaffViewTemplate>
  )
}
