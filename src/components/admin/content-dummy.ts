// Task 020 더미: 2차 어드민 내부시설·의료진·상담진 관리 화면(PRD 17-1, 어드민 와이어프레임 버전 8).
// 진짜 화면처럼 보이게 1차 코드 데이터(src/lib/content/data)에서 값을 가져온다. 개인정보는 없다.
// Task 024 에서 Payload 조회(로그인·역할 확인)로 바뀐다.
import {
  counselingMatrix,
  counselingWeekdays,
} from "@/app/(frontend)/counselors/_components/counseling-schedule"
import { facilityGallery } from "@/lib/content/data/facility-gallery"
import { faqs } from "@/lib/content/data/faqs"
import { staffMembers } from "@/lib/content/data/staff-members"
import type {
  CareerCategory,
  FacilityZone,
  IsoDateTime,
  StaticImage,
  Weekday,
  WeeklyScheduleStatus,
} from "@/lib/content/types"
import { isoDateTime } from "@/lib/kst"

// ---------------------------------------------------------------------------
// 내부시설
// ---------------------------------------------------------------------------

export type AdminFacilityPhoto = {
  photo: StaticImage
  caption: string
}

export type AdminFacilityZone = {
  zone: FacilityZone
  label: string
  photos: readonly AdminFacilityPhoto[]
}

// 구역 이름과 순서는 공개 내부시설 화면(facilities/_components/facility-gallery.tsx)과 같다
const facilityZoneLabels: readonly { zone: FacilityZone; label: string }[] = [
  { zone: "reception", label: "접수·대기실" },
  { zone: "clinicRoom", label: "진료실" },
  { zone: "testingRoom", label: "검사실" },
  { zone: "therapyRoom", label: "치료실" },
  { zone: "counselingRoom", label: "상담실" },
]

export const adminFacilityZones: readonly AdminFacilityZone[] =
  facilityZoneLabels.map(({ zone, label }) => ({
    zone,
    label,
    photos: facilityGallery.items
      .filter((item) => item.zone === zone)
      .map(({ photo, caption }) => ({ photo, caption })),
  }))

// ---------------------------------------------------------------------------
// 의료진
// ---------------------------------------------------------------------------

export type AdminScheduleDay = {
  day: Weekday
  label: string
  status: WeeklyScheduleStatus
}

export type AdminDoctor = {
  id: number
  /** 화면에 보이는 이름. 예: "임미정 원장" */
  displayName: string
  photo: StaticImage
  days: readonly AdminScheduleDay[]
}

const weekdayLabels: readonly { day: Weekday; label: string }[] = [
  { day: "mon", label: "월" },
  { day: "tue", label: "화" },
  { day: "wed", label: "수" },
  { day: "thu", label: "목" },
  { day: "fri", label: "금" },
  { day: "sat", label: "토" },
]

export const adminDoctors: readonly AdminDoctor[] = staffMembers
  .filter((member) => member.kind === "doctor")
  .map((member) => ({
    id: member.id,
    displayName: `${member.name} ${member.title}`,
    photo: member.photo,
    days: weekdayLabels.map(({ day, label }) => ({
      day,
      label,
      status:
        member.weeklySchedule?.find((entry) => entry.day === day)?.status ??
        "open",
    })),
  }))

// ---------------------------------------------------------------------------
// 상담진
// ---------------------------------------------------------------------------

export type AdminCounselingDay = {
  label: string
  isOn: boolean
}

export type AdminCareerGroup = {
  category: CareerCategory
  label: string
  lines: readonly string[]
}

export type AdminCounselor = {
  id: number
  /** 화면에 보이는 이름. 예: "장수진 선생님" */
  displayName: string
  photo: StaticImage
  days: readonly AdminCounselingDay[]
  careerGroups: readonly AdminCareerGroup[]
  /** 약력 줄 편집이 펼쳐진 상태인지. 와이어프레임처럼 한 분만 펼쳐 둔다 */
  isCareerOpen: boolean
}

// 약력 구분은 공개 상담진 화면(counselors/_components/counselor-detail.tsx)과 같다: 자격(affiliation) / 경력(career)
const counselorCareerGroups = [
  { category: "affiliation", label: "자격" },
  { category: "career", label: "경력" },
] as const satisfies readonly { category: CareerCategory; label: string }[]

export const adminCounselors: readonly AdminCounselor[] = staffMembers
  .filter((member) => member.kind === "counselor")
  .map((member, index) => {
    const onDays: Partial<Record<string, string>> =
      counselingMatrix.find((row) => row.memberId === member.id)?.days ?? {}
    return {
      id: member.id,
      displayName: `${member.name} 선생님`,
      photo: member.photo,
      days: counselingWeekdays.map((label) => ({
        label,
        isOn: label in onDays,
      })),
      careerGroups: counselorCareerGroups.map(({ category, label }) => ({
        category,
        label,
        lines: member.careers
          .filter((career) => career.category === category)
          .map((career) => career.content),
      })),
      isCareerOpen: index === 0,
    }
  })

// ---------------------------------------------------------------------------
// 초진접수 공지 (Task 021, 와이어프레임 #intake·#notices)
// ---------------------------------------------------------------------------

export type AdminIntakeNotice = {
  id: number
  title: string
  publishedAt: IsoDateTime
}

// 제목·날짜는 와이어프레임의 예시 값이다(실제 공지가 아니다)
export const adminIntakeNotices: readonly AdminIntakeNotice[] = [
  {
    id: 2,
    title: "12월 초진 접수 안내",
    publishedAt: isoDateTime("2026-11-13T00:00:00.000Z"),
  },
  {
    id: 1,
    title: "11월 초진 접수 안내",
    publishedAt: isoDateTime("2026-11-01T00:00:00.000Z"),
  },
]

// 공지 쓰기 창에 채워 둔 예시 값(와이어프레임 그대로)
export const adminIntakeNoticeDraft = {
  title: "12월 초진 접수 안내",
  body: "12월 초진 접수는 …",
} as const

// ---------------------------------------------------------------------------
// 자주 묻는 질문 (와이어프레임 #faq)
// ---------------------------------------------------------------------------

export type AdminFaq = {
  id: number
  question: string
  answer: string
  /** 질문·답 편집 칸이 펼쳐진 상태인지. 와이어프레임처럼 하나만 펼쳐 둔다 */
  isOpen: boolean
}

export const adminFaqs: readonly AdminFaq[] = faqs
  .toSorted((a, b) => a.order - b.order)
  .map(({ id, question, answer }, index) => ({
    id,
    question,
    answer,
    isOpen: index === 0,
  }))
