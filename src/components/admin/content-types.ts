// 2차 어드민 내부시설·의료진·상담진·자주 묻는 질문 화면(PRD 17-1, 어드민 와이어프레임 버전 8)의 props 타입과 고정 목록.
// 값은 views/content-views.tsx 가 Payload 에서 읽어 채운다(content-data.ts). 저장은 content-actions.ts.
// 화면이 저장할 때 다시 보내야 하는 식별자(문서 id, media id, 목록 줄 id)도 함께 담는다(Task 024-1).
// 순수 타입·상수라 서버·클라이언트·테스트 어디서나 불러도 된다.
import type {
  CareerCategory,
  FacilityZone,
  StaticImage,
  Weekday,
  WeeklyScheduleStatus,
} from "@/lib/content/types"

/** 원장 진료 요일·상담 요일에 쓰는 요일(일요일 없음) */
export type Workday = Exclude<Weekday, "sun">

export const workdays = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
] as const satisfies readonly Workday[]

export const workdayLabels: readonly { day: Workday; label: string }[] = [
  { day: "mon", label: "월" },
  { day: "tue", label: "화" },
  { day: "wed", label: "수" },
  { day: "thu", label: "목" },
  { day: "fri", label: "금" },
  { day: "sat", label: "토" },
]

// ---------------------------------------------------------------------------
// 내부시설
// ---------------------------------------------------------------------------

export type AdminFacilityPhoto = {
  /** facility-gallery.items 의 줄 id. 화면 안에서 사진을 구분하는 값(저장할 때는 보내지 않는다) */
  id: string
  /** 사진(media) 문서 id. 저장할 때 이 값을 보낸다. 사진이 지워져 관계가 비면 null */
  mediaId: number | null
  photo: StaticImage
  caption: string
}

export type AdminFacilityZone = {
  zone: FacilityZone
  label: string
  photos: readonly AdminFacilityPhoto[]
}

// 구역 이름과 순서는 공개 내부시설 화면(facilities/_components/facility-gallery.tsx)과 같다
export const facilityZoneLabels: readonly {
  zone: FacilityZone
  label: string
}[] = [
  { zone: "reception", label: "접수·대기실" },
  { zone: "clinicRoom", label: "진료실" },
  { zone: "testingRoom", label: "검사실" },
  { zone: "therapyRoom", label: "치료실" },
  { zone: "counselingRoom", label: "상담실" },
]

// ---------------------------------------------------------------------------
// 의료진
// ---------------------------------------------------------------------------

export type AdminScheduleDay = {
  day: Workday
  label: string
  status: WeeklyScheduleStatus
}

export type AdminDoctor = {
  /** staff-members 문서 id */
  id: number
  /** 화면에 보이는 이름. 예: "임미정 원장" */
  displayName: string
  /** 지금 사진(media) 문서 id. 사진이 지워져 관계가 비면 null */
  photoMediaId: number | null
  photo: StaticImage
  /** 사진 바꾸기에서 지금 사진에 설명 글이 없을 때 쓰는 설명 글. "이름 + 직함"(예: "임미정 원장") */
  defaultPhotoAlt: string
  days: readonly AdminScheduleDay[]
}

// ---------------------------------------------------------------------------
// 상담진
// ---------------------------------------------------------------------------

export type AdminCounselingDay = {
  day: Workday
  label: string
  isOn: boolean
}

/** 상담진 화면이 고치는 약력 구분. 다른 구분(학력·수련, 수상·논문) 줄은 저장할 때 그대로 둔다 */
export type CounselorCareerCategory = Extract<
  CareerCategory,
  "affiliation" | "career"
>

export type AdminCareerGroup = {
  category: CounselorCareerCategory
  label: string
  lines: readonly string[]
}

export type AdminCounselor = {
  /** staff-members 문서 id */
  id: number
  /** 화면에 보이는 이름. 예: "장수진 선생님" */
  displayName: string
  /** 지금 사진(media) 문서 id. 사진이 지워져 관계가 비면 null */
  photoMediaId: number | null
  photo: StaticImage
  /** 사진 바꾸기에서 지금 사진에 설명 글이 없을 때 쓰는 설명 글. "이름 + 직함"(예: "장수진 임상심리사") */
  defaultPhotoAlt: string
  days: readonly AdminCounselingDay[]
  careerGroups: readonly AdminCareerGroup[]
  /** 약력 줄 편집이 펼쳐진 상태인지. 와이어프레임처럼 한 분만 펼쳐 둔다 */
  isCareerOpen: boolean
}

// 약력 구분은 공개 상담진 화면(counselors/_components/counselor-detail.tsx)과 같다: 자격(affiliation) / 경력(career)
export const counselorCareerGroups = [
  { category: "affiliation", label: "자격" },
  { category: "career", label: "경력" },
] as const satisfies readonly {
  category: CounselorCareerCategory
  label: string
}[]

// ---------------------------------------------------------------------------
// 자주 묻는 질문
// ---------------------------------------------------------------------------

export type AdminFaq = {
  /** faqs 문서 id */
  id: number
  question: string
  answer: string
  /** 질문·답 편집 칸이 펼쳐진 상태인지. 와이어프레임처럼 하나만 펼쳐 둔다 */
  isOpen: boolean
}
