import { redirect } from "next/navigation"
import type { AdminViewServerProps } from "payload"

import { AdminContentBanners } from "@/components/admin/content-banners"
import { AdminContentBooks } from "@/components/admin/content-books"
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
import {
  canUseContentScreen,
  type ContentScreen,
} from "@/components/admin/content-roles"
import { requireActiveStaff, StaffViewTemplate } from "./staff-view"

// 2차 어드민 화면(ROADMAP Task 020·021·024).
// - 홈 첫 화면·홈 사진·진료시간·내부시설·의료진·상담진·치료 프로그램·자주 묻는 질문: Payload 에서 읽은 값을 보여 준다(Task 024-1, 캐시하지 않음, content-data.ts).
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

// /admin/home: 역할은 content-roles.ts 표를 따른다(아래 화면도 같다)
export async function ContentHomeView(props: AdminViewServerProps) {
  const { payload, user } = requireContentScreen(props, "home")
  const hero = await loadAdminHomeHero(payload, user)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentHome hero={hero} />
    </StaffViewTemplate>
  )
}

// /admin/banners
export async function ContentBannersView(props: AdminViewServerProps) {
  const { payload, user } = requireContentScreen(props, "banners")
  const banners = await loadAdminBanners(payload, user)
  return (
    <StaffViewTemplate props={props}>
      <AdminContentBanners banners={banners} />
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
  // 역서 표지는 의료진 목록 아래에 따로 둔다(content-books.tsx, 저장도 따로)
  return (
    <StaffViewTemplate props={props}>
      <div className="flex flex-col gap-10">
        <AdminContentDoctors doctors={doctors} />
        <AdminContentBooks books={books} />
      </div>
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
