// 2차 어드민 내부시설·의료진·상담진·치료 프로그램·자주 묻는 질문 화면(PRD 17-1, 어드민 와이어프레임 버전 8)의 props 타입과 고정 목록.
// 값은 views/content-views.tsx 가 Payload 에서 읽어 채운다(content-data.ts). 저장은 content-actions.ts.
// 화면이 저장할 때 다시 보내야 하는 식별자(문서 id, media id, 목록 줄 id)도 함께 담는다(Task 024-1).
// 순수 타입·상수라 서버·클라이언트·테스트 어디서나 불러도 된다.
import type {
  CareerCategory,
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
  /** facility-gallery.zones.photos 의 줄 id. 화면 안에서 사진을 구분하는 값(저장할 때는 보내지 않는다) */
  id: string
  /** 사진(media) 문서 id. 저장할 때 이 값을 보낸다. 사진이 지워져 관계가 비면 null */
  mediaId: number | null
  photo: StaticImage
  /** 캡션. 비워도 된다(빈 문자열). 입력 중인 값 그대로 들고 있다가 저장할 때 서버가 앞뒤 공백을 다듬는다 */
  caption: string
}

/** 시설 하나(공개 화면의 탭 하나). 이름·순서는 관리자가 정한다(사용자 승인 2026-12-23) */
export type AdminFacilityZone = {
  /** facility-gallery.zones 의 줄 id. 새로 추가해 아직 저장하지 않은 시설은 "new-zone-N" 임시 id(저장할 때는 보내지 않는다) */
  id: string
  /** 시설 이름. 입력 중인 값 그대로 들고 있다가 저장할 때 앞뒤 공백을 다듬는다 */
  name: string
  /** 아직 저장하지 않은 새 시설이면 true. × 로 지울 때 확인 없이 바로 뺀다 */
  isNew: boolean
  photos: readonly AdminFacilityPhoto[]
}

/** 시설 이름 글자 수 상한(잠정). 공개 화면 탭 한 개에 한 줄로 들어가는 길이로 잡았다 */
export const FACILITY_NAME_MAX = 20

/** 사진 캡션 글자 수 상한(잠정, 사용자 승인 2026-12-23 "넉넉히"). 캡션은 비워도 된다 */
export const FACILITY_CAPTION_MAX = 60

// ---------------------------------------------------------------------------
// 의료진
// ---------------------------------------------------------------------------

export type AdminScheduleDay = {
  day: Workday
  label: string
  status: WeeklyScheduleStatus
}

/** 새로 추가하는 원장의 직함 */
export const NEW_DOCTOR_TITLE = "원장"

export type AdminDoctor = {
  /** staff-members 문서 id. 화면에서 새로 추가해 아직 저장하지 않은 원장은 음수 임시 id */
  id: number
  name: string
  /** 직함. 예: "원장" */
  title: string
  /** 진료실 번호(1부터). 초진 접수 글의 희망 의사도 이 번호로 저장한다. 새 원장은 추가할 때 다음 번호를 받는다 */
  roomNumber: number | null
  /** 한 줄 약력(홈·의료진 카드에 보인다). 모든 원장이 화면에서 고친다(사용자 승인 2026-12-23) */
  summary: string
  /** 지금 사진(media) 문서 id. 사진이 지워졌거나 새 원장이 아직 사진을 고르지 않았으면 null */
  photoMediaId: number | null
  photo: StaticImage
  days: readonly AdminScheduleDay[]
  /** 약력 세 칸(학력·수련, 경력, 학회·자격·연수). 칸마다 약력 줄을 "\n" 으로 이은 글 */
  careers: DoctorCareerTexts
}

/** 의료진 화면이 고치는 약력 구분. 수상·논문(award) 줄은 칸이 없고 저장할 때 그대로 둔다(사용자 결정 2026-12-23) */
export type DoctorCareerCategory = Extract<
  CareerCategory,
  "education" | "career" | "affiliation"
>

export type DoctorCareerTexts = Record<DoctorCareerCategory, string>

// 칸 이름과 순서는 공개 원장 상세(doctors/_components/doctor-detail.tsx)의 약력 카드와 같다. 저장 순서도 이 순서다
export const doctorCareerGroups = [
  { category: "education", label: "학력·수련" },
  { category: "career", label: "경력" },
  { category: "affiliation", label: "학회·자격·연수" },
] as const satisfies readonly {
  category: DoctorCareerCategory
  label: string
}[]

/** 의료진 화면에서 원장 줄마다 보이는 역서 한 권. 함께 번역한 원장 줄에는 같은 책이 한 번씩 보인다 */
export type AdminBook = {
  /** books 문서 id */
  id: number
  title: string
  /** 번역한 원장(staff-members) id */
  translatorIds: number[]
  /** 지금 표지(media) 문서 id. 표지가 없으면(출간 예정 등) null */
  coverMediaId: number | null
  /** 미리 보기. 표지가 없으면 src 가 "" */
  cover: StaticImage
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
  /** staff-members 문서 id. 화면에서 새로 추가해 아직 저장하지 않은 상담진은 음수 임시 id */
  id: number
  name: string
  /** 직함. 예: "임상심리사". 새로 추가할 때만 화면에서 입력한다 */
  title: string
  /** 지금 사진(media) 문서 id. 사진이 지워졌거나 새 상담진이 아직 사진을 고르지 않았으면 null */
  photoMediaId: number | null
  photo: StaticImage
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
// 홈 첫 화면
// ---------------------------------------------------------------------------

export type AdminHomeHero = {
  /** 지금 공개 화면에 보이는 제목. 줄마다 "\n" 으로 잇는다(DB 가 비었으면 코드 기본 문구) */
  title: string
  description: string
}

// ---------------------------------------------------------------------------
// 홈 사진
// ---------------------------------------------------------------------------

export type AdminBanner = {
  /** banners 문서 id. 화면에서 새로 추가해 아직 저장하지 않은 사진은 음수 임시 id */
  id: number
  /** 지금 사진(media) 문서 id. 새 줄이 아직 사진을 고르지 않았으면 null */
  mediaId: number | null
  /** 미리 보기. 사진이 없으면 src 가 "" */
  photo: StaticImage
  /** 사진 설명(예: 접수대). 캐러셀 점 버튼 이름("{설명} 사진 보기")에 쓰인다 */
  locationLabel: string
  /** 끄면 홈 캐러셀에서 빠진다(지우지 않고 숨기기) */
  isVisible: boolean
}

// ---------------------------------------------------------------------------
// 진료시간
// ---------------------------------------------------------------------------

/** 요일 한 줄. 시각은 <input type="time"> 값 그대로 "HH:mm", 비었으면 "" */
export type AdminHoursDay = {
  day: Weekday
  /** 예: "월요일" */
  label: string
  isClosed: boolean
  start: string
  end: string
  lunchStart: string
  lunchEnd: string
}

// ---------------------------------------------------------------------------
// 치료 프로그램
// ---------------------------------------------------------------------------

export type AdminProgram = {
  /** 화면 안 구분 값(저장하지 않는다). 저장된 프로그램은 "saved-{자리}", 화면에서 더한 새 프로그램은 "new-{번호}".
   * 번호(01~)는 저장하지 않고 목록 자리에서 만든다(program-edit.ts programHeading) */
  id: string
  /** 아직 저장하지 않은 새 프로그램이면 true(× 를 누르면 확인 없이 뺀다) */
  isNew: boolean
  /** 지금 사진(media) 문서 id. 사진이 지워져 관계가 비거나 사진을 아직 고르지 않은 새 프로그램이면 null */
  photoMediaId: number | null
  /** 사진을 아직 고르지 않은 새 프로그램은 src 가 빈 값 */
  photo: StaticImage
  name: string
  description: string
  /** "이런 분께". 비어 있으면 "" */
  target: string
}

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
